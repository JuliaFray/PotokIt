<script lang="ts" setup>
import { computed, ref } from 'vue';
import BoardCard from '~/components/boards/BoardCard.vue';
import CreateBoardDialog from '~/components/boards/CreateBoardDialog.vue';
import WorkspaceForm from '~/components/workspace/WorkspaceForm.vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useWorkspacePermissions } from '~/composables/workspace/useWorkspacePermissions.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type { CreateBoardInput } from '~/types/board.types.ts';
import { PermissionTypes } from '~/types/permission.types.ts';

definePageMeta({ middleware: ['auth', 'workspace'] });

const route = useRoute();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const search = ref('');
const { workspaces, updateWorkspace } = useWorkspaces();
const workspaceRef = computed(() =>
  workspaces.value.find((workspace) => workspace.slug === workspaceSlug.value),
);
const workspaceIdRef = toRef(workspaceRef.value?.$id ?? '');
const { boards, createBoard, deleteBoard } = useBoard(workspaceIdRef);
const { can } = useWorkspacePermissions(workspaceRef);
const isCreateDialogOpen = ref(false);
const isRenameDialogOpen = ref(false);
const error = ref('');

const filteredBoards = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) {
    return boards.value;
  }

  return boards.value.filter((board) =>
    `${board.name} ${board.description}`.toLocaleLowerCase('ru').includes(query),
  );
});

const saveBoard = async (input: CreateBoardInput) => {
  try {
    const board = await createBoard(input);
    isCreateDialogOpen.value = false;
    await navigateTo(
      `/w/${encodeURIComponent(workspaceSlug.value)}/boards/${encodeURIComponent(board.slug)}`,
    );
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось создать доску.';
  }
};

const saveWorkspaceName = async (name: string) => {
  if (!workspaceRef.value?.$id) {
    return;
  }
  try {
    await updateWorkspace(name, workspaceRef.value.$id);
    isRenameDialogOpen.value = false;
    error.value = '';
  } catch (cause) {
    error.value =
      cause instanceof Error
        ? cause.message
        : 'Не удалось изменить название рабочего пространства.';
  }
};

const removeBoard = async (board: Board) => {
  if (!can(PermissionTypes.DeleteBoard)) {
    return;
  }
  if (!window.confirm(`Удалить доску «${board.name}»? Это действие нельзя отменить.`)) {
    return;
  }

  try {
    await deleteBoard(board.$id);
    error.value = '';
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось удалить доску.';
  }
};
</script>

<template>
  <section class="min-h-screen p-6 sm:p-8 lg:p-10">
    <div class="mx-auto max-w-7xl">
      <header class="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="mb-2 flex items-center gap-2 text-sm font-medium text-primary">
            Рабочее пространство · {{ workspaceRef?.name }}
            <button
              v-if="can(PermissionTypes.EditWorkSpace)"
              type="button"
              class="rounded p-1 text-muted-foreground transition hover:bg-secondary hover:text-foreground"
              :aria-label="`Изменить название пространства ${workspaceRef?.name}`"
              @click="isRenameDialogOpen = true"
            >
              <Icon name="lucide:pencil" size="15" aria-hidden="true" />
            </button>
          </p>
          <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Доски</h1>
          <p class="mt-2 text-muted-foreground">
            Выберите доску или создайте новую для своей команды.
          </p>
        </div>
        <div class="flex flex-wrap gap-3">
          <NuxtLink
            :to="`/w/${encodeURIComponent(workspaceSlug)}/settings/members`"
            class="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Icon name="lucide:users" size="17" aria-hidden="true" />
            Участники
          </NuxtLink>
          <UiButton class="gap-2" @click="isCreateDialogOpen = true">
            <Icon name="lucide:plus" size="17" aria-hidden="true" />
            Новая доска
          </UiButton>
        </div>
      </header>

      <p
        v-if="error"
        class="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400"
        role="alert"
      >
        {{ error }}
      </p>

      <section
        v-if="boards"
        class="mb-5 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between"
        aria-label="Список досок"
      >
        <h2 class="text-sm font-semibold text-muted-foreground">
          Мои доски <span class="ml-1">{{ boards.length }}</span>
        </h2>
        <label class="relative block w-full sm:w-72">
          <span class="sr-only">Поиск досок</span>
          <Icon
            name="lucide:search"
            size="17"
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            v-model="search"
            type="search"
            placeholder="Найти доску..."
            class="h-10 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </section>

      <section
        v-if="filteredBoards.length"
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Список досок"
      >
        <BoardCard
          v-for="board in filteredBoards"
          :key="board.$id"
          :board="board"
          :workspace-slug="workspaceSlug"
          :can-delete="can(PermissionTypes.DeleteBoard)"
          @delete="removeBoard"
        />
      </section>

      <section
        v-else-if="search"
        class="rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center"
        aria-live="polite"
      >
        <div
          class="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground"
        >
          <Icon name="lucide:search-x" size="22" aria-hidden="true" />
        </div>
        <h2 class="text-lg font-semibold">Ничего не найдено</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Измените поисковый запрос и попробуйте снова.
        </p>
        <UiButton class="mt-5" variant="outline" @click="search = ''">Сбросить поиск</UiButton>
      </section>

      <section
        v-else
        class="rounded-xl border border-dashed border-border bg-card/50 px-6 py-16 text-center"
      >
        <div
          class="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground"
        >
          <Icon name="lucide:layout-dashboard" size="22" aria-hidden="true" />
        </div>
        <h2 class="text-lg font-semibold">Пока нет досок</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Создайте первую доску, чтобы организовать задачи.
        </p>
        <UiButton class="mt-5" @click="isCreateDialogOpen = true">Создать доску</UiButton>
      </section>

      <CreateBoardDialog
        :open="isCreateDialogOpen"
        @close="isCreateDialogOpen = false"
        @create="saveBoard"
      />

      <div
        v-if="isRenameDialogOpen && workspaceRef"
        class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
        @click.self="isRenameDialogOpen = false"
        @keydown.esc="isRenameDialogOpen = false"
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-rename-title"
          class="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-2xl"
        >
          <h2 id="workspace-rename-title" class="mb-5 text-xl font-semibold">
            Изменить название пространства
          </h2>
          <WorkspaceForm
            :workspace="workspaceRef"
            @save="saveWorkspaceName"
            @cancel="isRenameDialogOpen = false"
          />
        </section>
      </div>
    </div>
  </section>
</template>
