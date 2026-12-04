<script lang="ts" setup>
import type { BoardCard, BoardColumn } from '~/types/board.types.ts';

const props = defineProps<{
  column: BoardColumn;
  panelId: string;
  panelColumnCount: number;
  canManage: boolean;
}>();
const emit = defineEmits<{
  moveCard: [cardId: string, columnId: string, panelId: string];
  addCard: [columnId: string, panelId: string];
  editCard: [card: BoardCard];
  deleteCard: [cardId: string, columnId: string];
  renameColumn: [columnId: string, name: string, panelId: string];
  deleteColumn: [columnId: string, panelId: string];
  reorderColumn: [columnId: string, direction: -1 | 1, panelId: string];
}>();
const editingName = ref(false);
const nameDraft = ref(props.column.name);

watch(
  () => props.column.name,
  (name) => {
    nameDraft.value = name;
  },
);
const saveName = () => {
  const name = nameDraft.value.trim();
  if (name) {
    emit('renameColumn', props.column.id, name, props.panelId);
  } else {
    nameDraft.value = props.column.name;
  }
  editingName.value = false;
};

const onDragStart = (event: DragEvent, cardId: string) => {
  event.dataTransfer?.setData('text/plain', cardId);
  event.dataTransfer?.setData('application/x-card-id', cardId);
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
  }
};
const onDrop = (event: DragEvent) => {
  const cardId =
    event.dataTransfer?.getData('application/x-card-id') ||
    event.dataTransfer?.getData('text/plain');
  if (cardId) {
    emit('moveCard', cardId, props.column.id, props.panelId);
  }
};
</script>

<template>
  <section
    class="flex w-[300px] shrink-0 flex-col self-start rounded-xl border border-border bg-secondary/40"
    @dragenter.prevent
    @dragover.prevent
    @dragleave.prevent
    @drop.prevent="onDrop"
  >
    <header class="flex items-center justify-between gap-2 px-3 py-3">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <span class="size-2 shrink-0 rounded-full bg-primary" />
        <input
          v-if="editingName && canManage"
          v-model="nameDraft"
          autofocus
          maxlength="80"
          class="h-8 min-w-0 flex-1 rounded border border-input bg-background px-2 text-sm font-semibold outline-none focus:border-primary"
          :aria-label="`Название колонки ${column.name}`"
          @keydown.enter.prevent="saveName"
          @keydown.esc="
            editingName = false;
            nameDraft = column.name;
          "
          @blur="saveName"
        />
        <button
          v-else-if="canManage"
          type="button"
          class="truncate text-left font-semibold hover:text-primary"
          :aria-label="`Переименовать колонку ${column.name}`"
          @click="editingName = true"
        >
          {{ column.name }}
        </button>
        <h2 v-else class="truncate font-semibold">{{ column.name }}</h2>
        <span class="rounded-full bg-background px-2 py-0.5 text-xs text-muted-foreground">{{
          column.cards.length
        }}</span>
      </div>
      <div class="flex shrink-0 items-center gap-0.5">
        <button
          v-if="canManage"
          type="button"
          class="grid size-7 place-items-center rounded text-muted-foreground hover:bg-background disabled:opacity-40"
          :disabled="column.position === 0"
          :aria-label="`Переместить ${column.name} влево`"
          @click="emit('reorderColumn', column.id, -1, panelId)"
        >
          <Icon name="lucide:arrow-left" size="14" />
        </button>
        <button
          v-if="canManage"
          type="button"
          class="grid size-7 place-items-center rounded text-muted-foreground hover:bg-background disabled:opacity-40"
          :disabled="column.position === panelColumnCount - 1"
          :aria-label="`Переместить ${column.name} вправо`"
          @click="emit('reorderColumn', column.id, 1, panelId)"
        >
          <Icon name="lucide:arrow-right" size="14" />
        </button>
        <button
          v-if="canManage"
          type="button"
          class="grid size-7 place-items-center rounded text-muted-foreground hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
          :disabled="panelColumnCount <= 1"
          :aria-label="`Удалить колонку ${column.name}`"
          @click="emit('deleteColumn', column.id, panelId)"
        >
          <Icon name="lucide:trash-2" size="14" />
        </button>
        <UiButton
          variant="ghost"
          size="icon"
          class="size-8 shrink-0 text-muted-foreground"
          :aria-label="`Добавить карточку в колонку ${column.name}`"
          @click="emit('addCard', column.id, panelId)"
          ><Icon name="lucide:plus" size="17"
        /></UiButton>
      </div>
    </header>

    <div class="flex min-h-16 flex-col gap-2 px-2 pb-2">
      <article
        v-for="card in column.cards"
        :key="card.$id"
        draggable="true"
        class="group cursor-grab rounded-lg border border-border bg-card p-3 shadow-sm transition hover:border-primary/50 hover:shadow-md active:cursor-grabbing"
        @dragstart="onDragStart($event, card.$id)"
        @click="emit('editCard', card)"
      >
        <div class="mb-2 flex items-start justify-between gap-2">
          <h3 class="text-sm font-medium leading-5">{{ card.title }}</h3>
          <button
            type="button"
            class="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus:opacity-100"
            :aria-label="`Удалить карточку ${card.title}`"
            @click.stop="emit('deleteCard', card.$id, column.id)"
          >
            <Icon name="lucide:trash-2" size="14" />
          </button>
        </div>
        <p v-if="card.description" class="line-clamp-2 text-xs leading-5 text-muted-foreground">
          {{ card.description }}
        </p>
        <footer class="mt-3 flex items-center justify-between text-xs text-muted-foreground">
          <span class="inline-flex items-center gap-1"
            ><Icon name="lucide:message-circle" size="14" />{{ card.commentsCount ?? 0 }}</span
          >
          <span v-if="card.dueDate" class="inline-flex items-center gap-1"
            ><Icon name="lucide:calendar-days" size="14" />{{ card.dueDate }}</span
          >
        </footer>
      </article>
      <button
        type="button"
        class="flex items-center gap-2 rounded-md px-2 py-2 text-sm text-muted-foreground transition hover:bg-card hover:text-foreground"
        @click="emit('addCard', column.id, panelId)"
      >
        <Icon name="lucide:plus" size="16" /> Добавить карточку
      </button>
    </div>
  </section>
</template>
