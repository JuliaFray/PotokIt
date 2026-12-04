<script lang="ts" setup>
import { computed } from 'vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useBoardCard } from '~/composables/card/useBoardCard.ts';
import { useWorkspacePermissions } from '~/composables/workspace/useWorkspacePermissions.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type {
  BoardCard,
  BoardCardInput,
  BoardColumnDefinition,
  BoardPanel,
} from '~/types/board.types.ts';
import type { Board } from '~/types/workspace.types.ts';
import { PermissionTypes } from '~/types/permission.types.ts';
import CardDialog from './CardDialog.vue';
import Column from './Column.vue';

const DEFAULT_COLUMN_NAMES = ['К выполнению', 'В работе', 'На проверке', 'Готово'];
const createDefaultColumns = (panelId: string): BoardColumnDefinition[] =>
  DEFAULT_COLUMN_NAMES.map((name, position) => ({
    id:
      panelId === 'default'
        ? ['todo', 'progress', 'review', 'done'][position]!
        : `${panelId}-${position}`,
    name,
    position,
  }));
const COLLAPSE_STORAGE_PREFIX = 'potokit.board-panels.v1:';

const route = useRoute();
const props = defineProps<{ boardSlug: string }>();
const { workspaces } = useWorkspaces();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const workspaceIdRef = computed(
  () => workspaces.value.find((item) => item.slug === workspaceSlug.value)?.$id ?? '',
);
const { boards, updatePanels } = useBoard(workspaceIdRef);
const boardRef = computed(() => boards.value.find((item) => item.slug === props.boardSlug));
const boardIdRef = computed(() => boardRef.value?.$id ?? '');
const workspaceForPermissions = computed(() =>
  workspaces.value.find((item) => item.slug === workspaceSlug.value),
);
const { can } = useWorkspacePermissions(workspaceForPermissions);
const canManage = computed(() => can(PermissionTypes.EditBoard));
const panels = computed<BoardPanel[]>(() => {
  const saved = (boardRef.value as (Board | undefined) & { panels?: BoardPanel[] })?.panels;
  if (!saved?.length) {
    return [
      { id: 'default', name: 'Основная', position: 0, columns: createDefaultColumns('default') },
    ];
  }
  return saved.map((panel) => ({
    ...panel,
    columns: panel.columns?.length ? panel.columns : createDefaultColumns(panel.id),
  }));
});
const panelsRef = computed(() => panels.value);
const { columns, moveCard, addCard, updateCard, deleteCard, renameBoard } = useBoardCard(
  boardIdRef,
  panelsRef,
);

const search = ref('');
const isCardDialogOpen = ref(false);
const cardDialogColumnId = ref('');
const cardDialogPanelId = ref('default');
const editingCard = ref<BoardCard | null>(null);
const boardTitle = ref('');
const isRenamingBoard = ref(false);
const collapsedPanels = ref<string[]>([]);
const panelStateReady = ref(false);
const panelError = ref('');
const isSavingPanel = ref(false);
const draggedPanelId = ref<string | null>(null);
const dropTargetPanelId = ref<string | null>(null);
const renamingPanelId = ref('');
const panelNameDraft = ref('');

watch(
  boardIdRef,
  (boardId) => {
    panelStateReady.value = false;
    collapsedPanels.value = [];
    if (!import.meta.client || !boardId) {
      return;
    }
    try {
      const stored = localStorage.getItem(`${COLLAPSE_STORAGE_PREFIX}${boardId}`);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      collapsedPanels.value = Array.isArray(parsed)
        ? parsed.filter((id): id is string => typeof id === 'string')
        : [];
    } catch {
      collapsedPanels.value = [];
    }
    panelStateReady.value = true;
  },
  { immediate: true },
);
watch(
  collapsedPanels,
  (ids) => {
    if (!import.meta.client || !panelStateReady.value || !boardIdRef.value) {
      return;
    }
    localStorage.setItem(`${COLLAPSE_STORAGE_PREFIX}${boardIdRef.value}`, JSON.stringify(ids));
  },
  { deep: true },
);

const filteredColumns = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) {
    return columns.value;
  }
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
const openNewCard = (
  columnId = panels.value[0]?.columns[0]?.id ?? '',
  panelId = panels.value[0]?.id ?? 'default',
) => {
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
  if (cardId) {
    await updateCard(cardId, input);
  } else {
    await addCard(columnId, input, cardDialogPanelId.value);
  }
  closeCardDialog();
};
const saveBoardTitle = () => {
  const title = boardTitle.value.trim();
  if (title) {
    renameBoard(title);
  }
  isRenamingBoard.value = false;
};
const togglePanel = (id: string) => {
  collapsedPanels.value = collapsedPanels.value.includes(id)
    ? collapsedPanels.value.filter((item) => item !== id)
    : [...collapsedPanels.value, id];
};
const persistPanels = async (next: BoardPanel[]) => {
  if (!boardIdRef.value) {
    return false;
  }
  isSavingPanel.value = true;
  panelError.value = '';
  try {
    await updatePanels(
      boardIdRef.value,
      next.map((panel, position) => ({
        ...panel,
        position,
        columns: panel.columns.map((column, columnPosition) => ({
          ...column,
          position: columnPosition,
        })),
      })),
    );
    return true;
  } catch (cause) {
    panelError.value =
      cause instanceof Error ? cause.message : 'Не удалось сохранить изменения панелей.';
    return false;
  } finally {
    isSavingPanel.value = false;
  }
};
const onPanelDragStart = (event: DragEvent, panel: BoardPanel) => {
  if (!canManage.value || !event.dataTransfer) {
    return;
  }
  draggedPanelId.value = panel.id;
  event.dataTransfer.effectAllowed = 'move';
  event.dataTransfer.setData('application/x-board-panel-id', panel.id);
};
const onPanelDragOver = (event: DragEvent, panel: BoardPanel) => {
  if (!draggedPanelId.value || draggedPanelId.value === panel.id) {
    return;
  }
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = 'move';
  }
  dropTargetPanelId.value = panel.id;
};
const onPanelDrop = async (event: DragEvent, target: BoardPanel) => {
  event.preventDefault();
  const sourceId =
    draggedPanelId.value || event.dataTransfer?.getData('application/x-board-panel-id');
  draggedPanelId.value = null;
  dropTargetPanelId.value = null;
  if (!canManage.value || !sourceId || sourceId === target.id || isSavingPanel.value) {
    return;
  }
  const ordered = [...panels.value].sort((a, b) => a.position - b.position);
  const from = ordered.findIndex((panel) => panel.id === sourceId);
  const to = ordered.findIndex((panel) => panel.id === target.id);
  if (from < 0 || to < 0) {
    return;
  }
  const [panel] = ordered.splice(from, 1);
  if (panel) {
    ordered.splice(to, 0, panel);
  }
  await persistPanels(ordered);
};
const onPanelDragEnd = () => {
  draggedPanelId.value = null;
  dropTargetPanelId.value = null;
};
const addPanel = async () => {
  const id = globalThis.crypto?.randomUUID?.() ?? `panel-${Date.now()}`;
  await persistPanels([
    ...panels.value,
    {
      id,
      name: `Панель ${panels.value.length + 1}`,
      position: panels.value.length,
      columns: createDefaultColumns(id),
    },
  ]);
};
const startRenamePanel = (panel: BoardPanel) => {
  renamingPanelId.value = panel.id;
  panelNameDraft.value = panel.name;
};
const savePanelName = async () => {
  const name = panelNameDraft.value.trim();
  if (!name || !renamingPanelId.value) {
    return;
  }
  if (
    await persistPanels(
      panels.value.map((panel) =>
        panel.id === renamingPanelId.value ? { ...panel, name } : panel,
      ),
    )
  ) {
    renamingPanelId.value = '';
  }
};
const removePanel = async (panel: BoardPanel) => {
  if (panels.value.length <= 1) {
    panelError.value = 'У доски должна оставаться хотя бы одна панель.';
    return;
  }
  if (!window.confirm(`Удалить панель «${panel.name}»? Задачи будут перенесены в другую панель.`)) {
    return;
  }
  const targetPanel = panels.value.find((item) => item.id !== panel.id);
  if (!targetPanel) {
    return;
  }
  for (const column of columns.value.filter((item) =>
    panel.columns.some((definition) => definition.id === item.id),
  )) {
    for (const card of [...column.cards]) {
      const targetColumn =
        targetPanel.columns[Math.min(column.position, targetPanel.columns.length - 1)] ??
        targetPanel.columns[0];
      if (targetColumn) {
        await moveCard(card.$id, targetColumn.id, targetPanel.id);
      }
    }
  }
  await persistPanels(panels.value.filter((item) => item.id !== panel.id));
  collapsedPanels.value = collapsedPanels.value.filter((id) => id !== panel.id);
};
const addColumn = async (panel: BoardPanel) => {
  const id = globalThis.crypto?.randomUUID?.() ?? `column-${Date.now()}`;
  await persistPanels(
    panels.value.map((item) =>
      item.id === panel.id
        ? {
            ...item,
            columns: [
              ...item.columns,
              { id, name: 'Новая колонка', position: item.columns.length },
            ],
          }
        : item,
    ),
  );
};
const renameColumn = async (columnId: string, name: string, panelId: string) => {
  await persistPanels(
    panels.value.map((panel) =>
      panel.id === panelId
        ? {
            ...panel,
            columns: panel.columns.map((column) =>
              column.id === columnId ? { ...column, name } : column,
            ),
          }
        : panel,
    ),
  );
};
const deleteColumn = async (columnId: string, panelId: string) => {
  const panel = panels.value.find((item) => item.id === panelId);
  if (!panel || panel.columns.length <= 1) {
    panelError.value = 'В панели должна оставаться хотя бы одна колонка.';
    return;
  }
  const destination = panel.columns.find((item) => item.id !== columnId);
  const column = panel.columns.find((item) => item.id === columnId);
  if (
    !column ||
    !destination ||
    !window.confirm(
      `Удалить колонку «${column.name}»? Карточки будут перенесены в соседнюю колонку.`,
    )
  ) {
    return;
  }
  for (const card of columns.value.find((item) => item.id === columnId)?.cards ?? []) {
    await moveCard(card.$id, destination.id, panelId);
  }
  await persistPanels(
    panels.value.map((item) =>
      item.id === panelId
        ? { ...item, columns: item.columns.filter((entry) => entry.id !== columnId) }
        : item,
    ),
  );
};
const reorderColumn = async (columnId: string, direction: -1 | 1, panelId: string) => {
  const panel = panels.value.find((item) => item.id === panelId);
  if (!panel) {
    return;
  }
  const ordered = [...panel.columns].sort((a, b) => a.position - b.position);
  const index = ordered.findIndex((column) => column.id === columnId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= ordered.length) {
    return;
  }
  [ordered[index], ordered[target]] = [ordered[target]!, ordered[index]!];
  await persistPanels(
    panels.value.map((item) =>
      item.id === panelId
        ? { ...item, columns: ordered.map((column, position) => ({ ...column, position })) }
        : item,
    ),
  );
};
</script>

<template>
  <main class="flex min-h-screen min-w-0 flex-col">
    <header class="border-b border-border bg-background/90 px-5 py-5 backdrop-blur sm:px-8">
      <div class="mx-auto max-w-[1600px]">
        <nav
          class="mb-5 flex items-center gap-2 text-sm text-muted-foreground"
          aria-label="Навигация"
        >
          <NuxtLink :to="`/w/${workspaceSlug}/boards`" class="hover:text-foreground">Доски</NuxtLink
          ><Icon name="lucide:chevron-right" size="15" aria-hidden="true" /><span
            class="text-foreground"
            >{{ boardRef?.name }}</span
          >
        </nav>
        <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"
            >
              <Icon name="lucide:layout-dashboard" size="22" />
            </div>
            <div class="min-w-0">
              <template v-if="canManage"
                ><input
                  v-if="isRenamingBoard"
                  v-model="boardTitle"
                  autofocus
                  class="h-9 w-full max-w-sm rounded border border-input bg-card px-2 text-xl font-bold outline-none focus:border-primary"
                  @keydown.enter="saveBoardTitle"
                  @keydown.esc="isRenamingBoard = false"
                  @blur="saveBoardTitle" /><button
                  v-else
                  type="button"
                  class="flex max-w-full items-center gap-2 text-left text-xl font-bold hover:text-primary sm:text-2xl"
                  @click="
                    boardTitle = `${boardRef?.name}`;
                    isRenamingBoard = true;
                  "
                >
                  <span class="truncate">{{ boardRef?.name }}</span
                  ><Icon name="lucide:pencil" size="15" /></button
              ></template>
              <h1 v-else class="text-xl font-bold sm:text-2xl">{{ boardRef?.name }}</h1>
              <p class="mt-0.5 text-sm text-muted-foreground">
                {{ boardCardCount }} карточек · {{ panels.length }} панелей
              </p>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <label class="relative w-full sm:w-56"
              ><span class="sr-only">Поиск карточек</span
              ><Icon
                name="lucide:search"
                size="16"
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" /><input
                v-model="search"
                type="search"
                placeholder="Найти карточку..."
                class="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:border-primary" /></label
            ><UiButton
              v-if="canManage"
              variant="outline"
              class="gap-2"
              :disabled="isSavingPanel"
              @click="addPanel"
              ><Icon name="lucide:plus" size="16" /> Добавить панель</UiButton
            >
          </div>
        </div>
      </div>
    </header>
    <section class="flex-1 overflow-auto px-5 py-6 sm:px-8" aria-label="Панели канбан-доски">
      <div class="mx-auto grid max-w-[1600px] gap-5">
        <p
          v-if="panelError"
          class="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {{ panelError }}
        </p>
        <section
          v-for="panel in panels"
          :key="panel.id"
          class="overflow-hidden rounded-xl border border-border bg-card/60 transition-colors"
          :class="{ 'border-primary ring-2 ring-primary/20': dropTargetPanelId === panel.id }"
          @dragover="onPanelDragOver($event, panel)"
          @drop="onPanelDrop($event, panel)"
          @dragend="onPanelDragEnd"
        >
          <header
            class="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3"
          >
            <div class="flex min-w-0 flex-1 items-center gap-2">
              <button
                v-if="canManage"
                type="button"
                draggable="true"
                class="grid size-8 shrink-0 cursor-grab place-items-center rounded-md text-muted-foreground hover:bg-secondary"
                :aria-label="`Перетащить панель ${panel.name}`"
                @dragstart.stop="onPanelDragStart($event, panel)"
                @dragend="onPanelDragEnd"
              >
                <Icon name="lucide:grip-vertical" size="17" /></button
              ><button
                type="button"
                class="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
                :aria-expanded="!collapsedPanels.includes(panel.id)"
                :aria-label="
                  collapsedPanels.includes(panel.id) ? 'Развернуть панель' : 'Свернуть панель'
                "
                @click="togglePanel(panel.id)"
              >
                <Icon
                  :name="
                    collapsedPanels.includes(panel.id)
                      ? 'lucide:chevron-right'
                      : 'lucide:chevron-down'
                  "
                  size="17"
                /></button
              ><input
                v-if="renamingPanelId === panel.id"
                v-model="panelNameDraft"
                autofocus
                maxlength="80"
                class="h-9 min-w-0 rounded-md border border-input bg-background px-3 text-sm font-semibold"
                @keydown.enter.prevent="savePanelName"
                @keydown.esc="renamingPanelId = ''"
                @blur="savePanelName"
              />
              <h2 v-else class="truncate text-base font-semibold">{{ panel.name }}</h2>
              <span class="rounded-full bg-secondary px-2 py-0.5 text-xs text-muted-foreground">{{
                columns
                  .filter((column) => panel.columns.some((item) => item.id === column.id))
                  .reduce((count, column) => count + column.cards.length, 0)
              }}</span>
            </div>
            <div v-if="canManage" class="flex items-center gap-1">
              <button
                type="button"
                class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-secondary"
                :aria-label="`Переименовать панель ${panel.name}`"
                @click="startRenamePanel(panel)"
              >
                <Icon name="lucide:pencil" size="15" /></button
              ><button
                type="button"
                class="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                :aria-label="`Удалить панель ${panel.name}`"
                @click="removePanel(panel)"
              >
                <Icon name="lucide:trash-2" size="15" />
              </button>
            </div>
          </header>
          <div v-if="!collapsedPanels.includes(panel.id)" class="overflow-x-auto p-4">
            <div class="flex items-start gap-4">
              <Column
                v-for="column in [...filteredColumns]
                  .filter((item) => panel.columns.some((def) => def.id === item.id))
                  .sort((a, b) => a.position - b.position)"
                :key="`${panel.id}-${column.id}`"
                :column="column"
                :panel-id="panel.id"
                :panel-column-count="panel.columns.length"
                :can-manage="canManage"
                @move-card="moveCard"
                @add-card="openNewCard"
                @edit-card="openCardEditor"
                @delete-card="deleteCard"
                @rename-column="renameColumn"
                @delete-column="deleteColumn"
                @reorder-column="reorderColumn"
              /><button
                v-if="canManage"
                type="button"
                class="flex h-12 w-[300px] shrink-0 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-muted-foreground hover:border-primary hover:text-primary"
                :disabled="isSavingPanel"
                @click="addColumn(panel)"
              >
                <Icon name="lucide:plus" size="17" /> Добавить колонку
              </button>
            </div>
          </div>
        </section>
      </div>
    </section>
    <CardDialog
      :open="isCardDialogOpen"
      :card="editingCard"
      :column-id="cardDialogColumnId"
      @close="closeCardDialog"
      @submit="saveCard"
    />
  </main>
</template>
