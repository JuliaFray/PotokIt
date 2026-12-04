<script lang="ts" setup>
import { computed } from 'vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useBoardCard } from '~/composables/card/useBoardCard.ts';
import { useWorkspacePermissions } from '~/composables/workspace/useWorkspacePermissions.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type { BoardCard, BoardCardInput, BoardPanel } from '~/types/board.types.ts';
import type { Board } from '~/types/workspace.types.ts';
import { PermissionTypes } from '~/types/permission.types.ts';
import CardDialog from './CardDialog.vue';
import Column from './Column.vue';

const route = useRoute();
const props = defineProps<{ boardSlug: string }>();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const boardSlugRef = toRef(props, 'boardSlug');
const { workspaces } = useWorkspaces();
const workspaceIdRef = computed(
  () => workspaces.value.find((workspace) => workspace.slug === workspaceSlug.value)?.$id ?? '',
);
const { boards, updatePanels } = useBoard(workspaceIdRef);
const boardRef = computed(() => boards.value.find((board) => board.slug === boardSlugRef.value));
const boardIdRef = computed(() => boardRef.value?.$id ?? '');
const { columns, moveCard, addCard, updateCard, deleteCard, renameBoard } =
  useBoardCard(boardIdRef);
const { can: canRenameBoard } = useWorkspacePermissions(undefined);

const search = ref('');
const isCardDialogOpen = ref(false);
const cardDialogColumnId = ref('');
const cardDialogPanelId = ref('default');
const editingCard = ref<BoardCard | null>(null);
const boardTitle = ref('');
const isRenamingBoard = ref(false);
const collapsedPanels = ref<string[]>([]);
const renamingPanelId = ref('');
const panelNameDraft = ref('');
const panelError = ref('');
const isSavingPanel = ref(false);

const panels = computed<BoardPanel[]>(() => {
  const saved = (boardRef.value as (Board | undefined) & { panels?: BoardPanel[] })?.panels;
  return saved?.length ? saved : [{ id: 'default', name: 'Основная', position: 0 }];
});
const filteredColumns = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) return columns.value;
  return columns.value.map((column) => ({
    ...column,
    cards: column.cards.filter((card) =>
      `${card.title} ${card.description ?? ''} ${(card.tags ?? []).join(' ')}`
        .toLocaleLowerCase('ru')
        .includes(query),
    ),
  }));
});
const boardCardCount = computed(() =>
  columns.value.reduce((sum, column) => sum + column.cards.length, 0),
);

const openNewCard = (columnId = columns.value[0]?.id ?? '', panelId = panels.value[0]?.id ?? 'default') => {
  editingCard.value = null;
  cardDialogColumnId.value = columnId;
  cardDialogPanelId.value = panelId;
  isCardDialogOpen.value = true;
};
const openCardEditor = (card: BoardCard) => {
  editingCard.value = card;
  cardDialogColumnId.value = '';
  cardDialogPanelId.value = card.panelId ?? panels.value[0]?.id ?? 'default';
  isCardDialogOpen.value = true;
};
const closeCardDialog = () => {
  isCardDialogOpen.value = false;
  editingCard.value = null;
};
const saveCard = async (input: BoardCardInput, columnId: string, cardId?: string) => {
  if (cardId) await updateCard(cardId, input);
  else await addCard(columnId, input, cardDialogPanelId.value);
  closeCardDialog();
};
const saveBoardTitle = () => {
  const nextTitle = boardTitle.value.trim();
  if (nextTitle) renameBoard(nextTitle);
  isRenamingBoard.value = false;
};
const togglePanel = (id: string) => {
  collapsedPanels.value = collapsedPanels.value.includes(id)
    ? collapsedPanels.value.filter((item) => item !== id)
    : [...collapsedPanels.value, id];
};
const persistPanels = async (nextPanels: BoardPanel[]) => {
  if (!boardIdRef.value) return;
  isSavingPanel.value = true;
  panelError.value = '';
  try {
    await updatePanels(boardIdRef.value, nextPanels);
  } catch (cause) {
    panelError.value = cause instanceof Error ? cause.message : 'Не удалось сохранить панель.';
  } finally {
    isSavingPanel.value = false;
  }
};
const addPanel = async () => {
  const panel: BoardPanel = {
    id: globalThis.crypto?.randomUUID?.() ?? `panel-${Date.now()}`,
    name: `Панель ${panels.value.length + 1}`,
    position: panels.value.length,
  };
  await persistPanels([...panels.value, panel]);
};
const startRenamePanel = (panel: BoardPanel) => {
  renamingPanelId.value = panel.id;
  panelNameDraft.value = panel.name;
};
const savePanelName = async () => {
  const name = panelNameDraft.value.trim();
  if (!name || !renamingPanelId.value) return;
  const next = panels.value.map((panel) =>
    panel.id === renamingPanelId.value ? { ...panel, name } : panel,
  );
  await persistPanels(next);
  renamingPanelId.value = '';
};
const removePanel = async (panel: BoardPanel) => {
  if (panels.value.length <= 1) {
    panelError.value = 'У доски должна оставаться хотя бы одна панель.';
    return;
  }
  if (!window.confirm(`Удалить панель «${panel.name}»? Задачи будут перенесены в другую панель.`)) return;
  const destination = panels.value.find((item) => item.id !== panel.id);
  if (!destination) return;
  panelError.value = '';
  try {
    const cards = columns.value.flatMap((column) =>
      column.cards.filter((card) => card.panelId === panel.id).map((card) => ({ card, column })),
    );
    for (const { card, column } of cards) {
      await moveCard(card.$id, column.id, destination.id);
    }
    await persistPanels(panels.value.filter((item) => item.id !== panel.id));
  } catch (cause) {
    panelError.value = cause instanceof Error ? cause.message : 'Не удалось удалить панель.';
  }
};
</script>

<template>
  <main class="flex min-h-screen min-w-0 flex-col">
    <header class="border-b border-border bg-background/90 px-5 py-5 backdrop-blur sm:px-8">
      <div class="mx-auto max-w-[1600px]">
        <nav class="mb-5 flex items-center gap-2 text-sm text-muted-foreground" aria-label="Навигация">
          <NuxtLink :to="`/w/${workspaceSlug}/boards`" class="hover:text-foreground">Доски</NuxtLink>
          <Icon name="lucide:chevron-right" size="15" aria-hidden="true" />
          <span class="text-foreground">{{ boardRef?.name }}</span>
        </nav>
        <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div class="flex min-w-0 items-center gap-3">
            <div class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
              <Icon name="lucide:layout-dashboard" size="22" aria-hidden="true" />
            </div>
            <div v-if="canRenameBoard(PermissionTypes.EditBoard)" class="min-w-0">
              <input
                v-if="isRenamingBoard"
                v-model="boardTitle"
                autofocus
                class="h-9 w-full max-w-sm rounded border border-input bg-card px-2 text-xl font-bold outline-none focus:border-primary"
                @keydown.enter="saveBoardTitle"
                @keydown.esc="isRenamingBoard = false"
                @blur="saveBoardTitle"
              />
              <button
                v-else
                type="button"
                class="flex max-w-full items-center gap-2 text-left text-xl font-bold tracking-tight hover:text-primary sm:text-2xl"
                @click="boardTitle = `${boardRef?.name}`; isRenamingBoard = true"
              >
                <span class="truncate">{{ `Доска ${boardRef?.name}` }}</span>
                <Icon name="lucide:pencil" size="15" class="shrink-0 text-muted-foreground" />
              </button>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ boardCardCount }} карточек · {{ panels.length }} панелей</p>
            </div>
            <div v-else>
              <h3 class="text-xl font-bold">{{ boardRef?.name }}</h3>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ boardCardCount }} карточек · {{ panels.length }} панелей</p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="relative w-full sm:w-56">
              <span class="sr-only">Поиск карточек</span>
              <Icon name="lucide:search" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input v-model="search" type="search" placeholder="Найти карточку..." class="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:border-primary" />
            </label>
            <UiButton variant="outline" class="gap-2" :disabled="isSavingPanel" @click="addPanel">
              <Icon name="lucide:plus" size="16" /> Добавить панель
            </UiButton>
          </div>
        </div>
      </div>
    </header>

    <section class="flex-1 overflow-auto px-5 py-6 sm:px-8" aria-label="Панели канбан-доски">
      <div class="mx-auto grid max-w-[1600px] gap-5">
        <p v-if="panelError" class="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">{{ panelError }}</p>
        <section v-for="panel in panels" :key="panel.id" class="overflow-hidden rounded-xl border border-border bg-card/60">
          <header class="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <div class="flex min-w-0 flex-1 items-center gap-2">
              <button type="button" class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary" :aria-label="collapsedPanels.includes(panel.id) ? 'Развернуть панель' : 'Свернуть панель'" :aria-expanded="!collapsedPanels.includes(panel.id)" @click="togglePanel(panel.id)">
                <Icon :name="collapsedPanels.includes(panel.id) ? 'lucide:chevron-right' : 'lucide:chevron-down'" size="17" />
              </button>
              <input v-if="renamingPanelId === panel.id" v-model="panelNameDraft" autofocus maxlength="80" class="h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm font-semibold outline-none focus:border-primary" @keydown.enter.prevent="savePanelName" @keydown.esc="renamingPanelId = ''" @blur="savePanelName" />
              <h2 v-else class="truncate text-base font-semibold">{{ panel.name }}</h2>
              <span class="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{{ columns.reduce((count, column) => count + column.cards.filter((card) => card.panelId === panel.id).length, 0) }}</span>
            </div>
            <div class="flex items-center gap-1">
              <button type="button" class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground" :aria-label="`Переименовать панель ${panel.name}`" @click="startRenamePanel(panel)"><Icon name="lucide:pencil" size="15" /></button>
              <button type="button" class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive" :aria-label="`Удалить панель ${panel.name}`" @click="removePanel(panel)"><Icon name="lucide:trash-2" size="15" /></button>
            </div>
          </header>
          <div v-if="!collapsedPanels.includes(panel.id)" class="overflow-x-auto p-4">
            <div class="flex items-start gap-4">
              <Column v-for="column in filteredColumns" :key="`${panel.id}-${column.id}`" :column="column" :panel-id="panel.id" @move-card="moveCard" @add-card="openNewCard" @edit-card="openCardEditor" @delete-card="deleteCard" />
            </div>
          </div>
        </section>
      </div>
    </section>

    <CardDialog :open="isCardDialogOpen" :card="editingCard" :column-id="cardDialogColumnId" @close="closeCardDialog" @submit="saveCard" />
  </main>
</template>
