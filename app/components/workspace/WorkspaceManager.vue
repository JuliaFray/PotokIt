<script setup lang="ts">
import { useWorkspaces } from '~/composables/workspace/useWorkspaces';
import type { Workspace } from '~/types/workspace.types.ts';
import WorkspaceForm from './WorkspaceForm.vue';

const { workspaces, hydrated, createWorkspace, updateWorkspace, deleteWorkspace } = useWorkspaces();
const search = ref('');
const dialogOpen = ref(false);
const activeWorkspace = ref<Nullable<Workspace>>(null);
const error = ref('');

const filteredWorkspaces = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) {
    return workspaces.value;
  }
  return workspaces.value.filter((workspace) =>
    workspace.name.toLocaleLowerCase('ru').includes(query),
  );
});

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
  if (
    !window.confirm(
      `Удалить рабочее пространство «${workspace.name}»? Это действие нельзя отменить.`,
    )
  ) {
    return;
  }
  await deleteWorkspace(workspace.$id);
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
        <UiButton class="shrink-0" @click="openCreate">
          <Icon name="lucide:plus" size="18" aria-hidden="true" />
          Создать пространство
        </UiButton>
      </header>

      <div v-if="!workspaces">Loading...</div>

      <section
        v-else
        class="mb-5 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between"
      >
        <h2 class="text-sm font-semibold text-muted-foreground">
          Мои пространства <span class="ml-1">{{ workspaces.length }}</span>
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

      <div v-if="!hydrated" class="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Загрузка">
        <div
          v-for="item in 3"
          :key="item"
          class="h-44 animate-pulse rounded-xl border border-border bg-card/60"
        />
      </div>

      <div v-if="!filteredWorkspaces">Loading...</div>

      <section
        v-else-if="filteredWorkspaces.length"
        class="grid gap-4 md:grid-cols-2 xl:grid-cols-3"
        aria-label="Список рабочих пространств"
      >
        <article
          v-for="workspace in filteredWorkspaces"
          :key="workspace.$id"
          class="group relative overflow-hidden rounded-xl border border-border bg-card transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-black/10"
        >
          <NuxtLink
            :to="`/w/${encodeURIComponent(workspace.slug)}/boards`"
            class="block p-5 pr-16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <div class="mb-5 grid size-11 place-items-center rounded-xl bg-primary/15 text-primary">
              <Icon name="lucide:layout-dashboard" size="22" aria-hidden="true" />
            </div>
            <h3 class="truncate text-lg font-semibold transition group-hover:text-primary">
              {{ workspace.name }}
            </h3>
            <p class="mt-1 text-sm text-muted-foreground">Открыть доски пространства</p>
            <p class="mt-5 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Icon name="lucide:arrow-up-right" size="15" aria-hidden="true" />
              {{ workspace.slug }}
            </p>
          </NuxtLink>

          <div class="absolute right-3 top-3 flex gap-1">
            <button
              type="button"
              class="grid size-9 place-items-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              :aria-label="`Редактировать ${workspace.name}`"
              title="Редактировать"
              @click="openEdit(workspace)"
            >
              <Icon name="lucide:pencil" size="16" aria-hidden="true" />
            </button>
            <button
              type="button"
              class="grid size-9 place-items-center rounded-md text-muted-foreground transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              :aria-label="`Удалить ${workspace.name}`"
              title="Удалить"
              @click="removeWorkspace(workspace)"
            >
              <Icon name="lucide:trash-2" size="16" aria-hidden="true" />
            </button>
          </div>
        </article>
      </section>

      <section
        v-else-if="search"
        class="rounded-xl border border-dashed border-border px-6 py-14 text-center"
        aria-live="polite"
      >
        <div
          class="mx-auto mb-4 grid size-12 place-items-center rounded-full bg-secondary text-muted-foreground"
        >
          <Icon name="lucide:search-x" size="22" aria-hidden="true" />
        </div>
        <h2 class="font-semibold">Ничего не найдено</h2>
        <p class="mt-1 text-sm text-muted-foreground">
          Измените поисковый запрос и попробуйте снова.
        </p>
      </section>

      <section
        v-else
        class="rounded-xl border border-dashed border-border bg-card/40 px-6 py-14 text-center"
      >
        <div
          class="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary"
        >
          <Icon name="lucide:panels-top-left" size="25" aria-hidden="true" />
        </div>
        <h2 class="text-lg font-semibold">Пока нет рабочих пространств</h2>
        <p class="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Создайте первое пространство, чтобы организовать задачи команды на канбан-досках.
        </p>
        <UiButton class="mt-5" @click="openCreate">
          <Icon name="lucide:plus" size="18" aria-hidden="true" />
          Создать пространство
        </UiButton>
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
          <div class="mb-6 flex items-start justify-between gap-4">
            <div>
              <h2 id="workspace-dialog-title" class="text-xl font-semibold">
                {{ activeWorkspace ? 'Редактировать пространство' : 'Новое пространство' }}
              </h2>
              <p class="mt-1 text-sm text-muted-foreground">
                {{
                  activeWorkspace
                    ? 'Измените название рабочего пространства.'
                    : 'Задайте название для нового пространства.'
                }}
              </p>
            </div>
            <button
              type="button"
              class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
              aria-label="Закрыть"
              @click="dialogOpen = false"
            >
              <Icon name="lucide:x" size="18" aria-hidden="true" />
            </button>
          </div>
          <p
            v-if="error"
            class="mb-4 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400"
            role="alert"
          >
            {{ error }}
          </p>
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
