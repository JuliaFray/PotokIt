<script setup lang="ts">
import { computed, ref } from 'vue';
import { useWorkspacePermissions } from '~/composables/workspace/useWorkspacePermissions';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces';
import { PermissionTypes } from '~/types/permission.types.ts';
import type { Workspace } from '~/types/workspace.types.ts';
import WorkspaceForm from './WorkspaceForm.vue';

const { workspaces, hydrated, createWorkspace, updateWorkspace, deleteWorkspace } = useWorkspaces();
const search = ref('');
const dialogOpen = ref(false);
const activeWorkspace = ref<Workspace | null>(null);
const error = ref('');
const authStore = useAuthStore();
const { can: canCreateWorkspace } = useWorkspacePermissions(undefined);
const filteredWorkspaces = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  return query
    ? workspaces.value.filter((item) => item.name.toLocaleLowerCase('ru').includes(query))
    : workspaces.value;
});
const canManage = (workspace: Workspace) => workspace.userOwner === authStore.user.email;
const openCreate = () => {
  activeWorkspace.value = null;
  error.value = '';
  dialogOpen.value = true;
};
const openEdit = (workspace: Workspace) => {
  activeWorkspace.value = workspace;
  error.value = '';
  dialogOpen.value = true;
};
const saveWorkspace = async (name: string) => {
  try {
    if (activeWorkspace.value) {
      await updateWorkspace(name, activeWorkspace.value.$id);
    } else {
      const workspace = await createWorkspace(name);
      dialogOpen.value = false;
      return navigateTo(`/w/${encodeURIComponent(workspace.slug)}/boards`);
    }
    dialogOpen.value = false;
  } catch (cause) {
    error.value =
      cause instanceof Error ? cause.message : 'Не удалось сохранить рабочее пространство.';
  }
};
const removeWorkspace = async (workspace: Workspace) => {
  if (!canManage(workspace)) {
    return;
  }
  if (
    !window.confirm(
      `Удалить рабочее пространство «${workspace.name}»? Это действие нельзя отменить.`,
    )
  ) {
    return;
  }
  try {
    await deleteWorkspace(workspace.$id);
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : 'Не удалось удалить пространство.';
  }
};
</script>

<template>
  <main class="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
    <div class="mx-auto max-w-6xl">
      <header class="mb-10 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="mb-2 text-sm font-medium text-primary">PotokIt · Kanban</p>
          <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Рабочие пространства</h1>
          <p class="mt-2 max-w-xl text-muted-foreground">
            Создавайте пространства для команд и управляйте своими канбан-досками.
          </p>
        </div>
        <UiButton
          v-if="canCreateWorkspace(PermissionTypes.CreateWorkSpace)"
          class="shrink-0"
          @click="openCreate"
        >
          <Icon name="lucide:plus" size="18" aria-hidden="true" /> Создать пространство
        </UiButton>
      </header>
      <section
        class="mb-5 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <h2 class="text-sm font-semibold text-muted-foreground">
          Доступные пространства <span class="ml-1">{{ workspaces.length }}</span>
        </h2>
        <label class="relative block w-full sm:w-72">
          <span class="sr-only">Поиск рабочих пространств</span>
          <Icon
            name="lucide:search"
            size="17"
            class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            v-model="search"
            type="search"
            placeholder="Найти пространство..."
            class="h-10 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
        </label>
      </section>
      <LayoutLoader v-if="!hydrated" />
      <section
        v-else-if="filteredWorkspaces.length"
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Список рабочих пространств"
      >
        <article
          v-for="workspace in filteredWorkspaces"
          :key="workspace.$id"
          class="group relative overflow-hidden rounded-xl border border-border bg-card"
        >
          <NuxtLink :to="`/w/${encodeURIComponent(workspace.slug)}/boards`" class="block p-5 pr-16">
            <div class="mb-5 grid size-11 place-items-center rounded-xl bg-primary/15 text-primary">
              <Icon name="lucide:layout-dashboard" size="22" />
            </div>
            <h3 class="truncate text-lg font-semibold">{{ workspace.name }}</h3>
            <p class="mt-1 text-sm text-muted-foreground">Открыть доски пространства</p>
            <p class="mt-5 text-xs text-muted-foreground">
              {{ canManage(workspace) ? 'Владелец' : 'Участник' }} · {{ workspace.slug }}
            </p>
          </NuxtLink>
          <div v-if="canManage(workspace)" class="absolute right-3 top-3 flex gap-1">
            <button
              type="button"
              class="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
              :aria-label="`Редактировать ${workspace.name}`"
              @click="openEdit(workspace)"
            >
              <Icon name="lucide:pencil" size="16" />
            </button>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-red-500/10 hover:text-red-400"
              :aria-label="`Удалить ${workspace.name}`"
              @click="removeWorkspace(workspace)"
            >
              <Icon name="lucide:trash-2" size="16" />
            </button>
          </div>
        </article>
      </section>
      <section v-else class="rounded-xl border border-dashed border-border px-6 py-14 text-center">
        <h2 class="font-semibold">
          {{ search ? 'Ничего не найдено' : 'Пока нет доступных пространств' }}
        </h2>
        <p class="mt-1 text-sm text-muted-foreground">
          {{
            search
              ? 'Измените поисковый запрос.'
              : 'Создайте пространство или попросите владельца добавить вас.'
          }}
        </p>
        <UiButton
          v-if="!search && canCreateWorkspace(PermissionTypes.CreateWorkSpace)"
          class="mt-5"
          @click="openCreate"
          >Создать пространство</UiButton
        >
      </section>
      <div
        v-if="dialogOpen"
        class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4"
        @click.self="dialogOpen = false"
        @keydown.esc="dialogOpen = false"
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-dialog-title"
          class="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-2xl"
        >
          <h2 id="workspace-dialog-title" class="mb-5 text-xl font-semibold">
            {{ activeWorkspace ? 'Редактировать пространство' : 'Новое пространство' }}
          </h2>
          <p v-if="error" class="mb-4 text-sm text-red-400" role="alert">{{ error }}</p>
          <WorkspaceForm
            :workspace="activeWorkspace"
            @save="saveWorkspace"
            @cancel="dialogOpen = false"
          />
        </section>
      </div>
    </div>
  </main>
</template>
