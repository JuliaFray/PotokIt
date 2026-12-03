<script lang="ts" setup>
import { computed, ref } from 'vue';
import BoardCard from '~/components/boards/BoardCard.vue';
import CreateBoardDialog from '~/components/boards/CreateBoardDialog.vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type { CreateBoardInput } from '~/types/board.types.ts';

definePageMeta({ middleware: ['auth', 'workspace'] });

const route = useRoute();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const search = ref('');
const { workspaces } = useWorkspaces();
const workspaceRef = computed(() =>
  workspaces.value.find((workspace) => workspace.slug === workspaceSlug.value),
);
const workspaceIdRef = toRef(workspaceRef.value?.$id ?? '');
const { boards, createBoard } = useBoard(workspaceIdRef);
const isCreateDialogOpen = ref(false);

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
  const board = await createBoard(input);

  isCreateDialogOpen.value = false;
  return navigateTo(
    `/w/${encodeURIComponent(workspaceSlug.value)}/boards/${encodeURIComponent(board.slug)}`,
  );
};
</script>

<template>
  <section class="min-h-screen p-6 sm:p-8 lg:p-10">
    <div class="mx-auto max-w-7xl">
      <header class="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="mb-2 text-sm font-medium text-primary">
            Рабочее пространство · {{ workspaceRef?.name }}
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
        v-if="filteredBoards && filteredBoards.length"
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Список досок"
      >
        <BoardCard
          v-for="board in boards"
          :key="board.$id"
          :board="board"
          :workspace-slug="workspaceSlug"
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
    </div>
  </section>
</template>
