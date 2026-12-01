<script lang="ts" setup>
import { computed } from 'vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useBoardCard } from '~/composables/card/useBoardCard.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type { BoardCard } from '~/types/board.types.ts';
import Column from './Column.vue';

const props = defineProps<{ boardSlug: string }>();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const boardSlugRef = toRef(props, 'boardSlug');
const { workspaces } = useWorkspaces();
const workspaceIdRef = computed(
  () => workspaces.value.find((workspace) => workspace.slug === workspaceSlug.value)?.$id ?? '',
);
const { boards } = useBoard(workspaceIdRef);
const boardRef = computed(() => boards.value.find((board) => board.slug === boardSlugRef.value));
const boardIdRef = toRef(boardRef.value?.$id ?? '');

const { columns, moveCard, addCard, deleteCard, renameBoard } = useBoardCard(boardIdRef);
const route = useRoute();

const search = ref('');
const isCreatingCard = ref(false);
const newCardTitle = ref('');
const newCardColumnId = ref('');
const editingCard = ref<BoardCard | null>(null);
const editTitle = ref('');
const editDescription = ref('');
const boardTitle = ref('');
const isRenamingBoard = ref(false);

const filteredColumns = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('ru');
  if (!query) {
    return columns.value;
  }
  return columns.value.map((column) => ({
    ...column,
    cards: column.cards.filter((card) =>
      `${card.title} ${card.description ?? ''}`.toLocaleLowerCase('ru').includes(query),
    ),
  }));
});

const boardCardCount = computed(() =>
  columns.value.reduce((sum, column) => sum + column.cards.length, 0),
);

function openNewCard(columnId = columns.value[0]?.id ?? '') {
  newCardColumnId.value = columnId;
  newCardTitle.value = '';
  isCreatingCard.value = true;
}

function submitNewCard() {
  const title = newCardTitle.value.trim();
  if (!title || !newCardColumnId.value) {
    return;
  }
  addCard(newCardColumnId.value, title);
  isCreatingCard.value = false;
}

function openCardEditor(card: BoardCard) {
  editingCard.value = card;
  editTitle.value = card.title;
  editDescription.value = card.description ?? '';
}

function saveCard() {
  if (!editingCard.value || !editTitle.value.trim()) {
    return;
  }
  editingCard.value.title = editTitle.value.trim();
  editingCard.value.description = editDescription.value.trim();
  editingCard.value = null;
}

function saveBoardTitle() {
  const nextTitle = boardTitle.value.trim();
  if (nextTitle) {
    renameBoard(nextTitle);
  }
  isRenamingBoard.value = false;
}
</script>

<template>
  <main class="flex min-h-screen min-w-0 flex-col">
    <header class="border-b border-border bg-background/90 px-5 py-5 backdrop-blur sm:px-8">
      <div class="mx-auto max-w-[1600px]">
        <nav
          class="mb-5 flex items-center gap-2 text-sm text-muted-foreground"
          aria-label="Навигация"
        >
          <NuxtLink :to="`/w/${workspaceSlug}/boards`" class="hover:text-foreground"
            >Доски
          </NuxtLink>
          <Icon name="lucide:chevron-right" size="15" aria-hidden="true" />
          <span class="text-foreground">{{ boardRef?.name }}</span>
        </nav>

        <div class="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary"
            >
              <Icon name="lucide:layout-dashboard" size="22" aria-hidden="true" />
            </div>
            <div class="min-w-0">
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
                @click="
                  boardTitle = `Доска ${boardRef?.name}`;
                  isRenamingBoard = true;
                "
              >
                <span class="truncate">{{ `Доска ${boardRef?.name}` }}</span>
                <Icon name="lucide:pencil" size="15" class="shrink-0 text-muted-foreground" />
              </button>
              <p class="mt-0.5 text-sm text-muted-foreground">{{ boardCardCount }} карточек</p>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <label class="relative w-full sm:w-56">
              <span class="sr-only">Поиск карточек</span>
              <Icon
                name="lucide:search"
                size="16"
                class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <input
                v-model="search"
                type="search"
                placeholder="Найти карточку..."
                class="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:border-primary"
              />
            </label>
            <UiButton variant="outline" class="gap-2" @click="openNewCard()">
              <Icon name="lucide:plus" size="16" />
              Добавить карточку
            </UiButton>
            <UiButton variant="outline" size="icon" aria-label="Настройки доски">
              <Icon name="lucide:ellipsis" size="18" />
            </UiButton>
          </div>
        </div>
      </div>
    </header>

    <section class="flex-1 overflow-x-auto px-5 py-6 sm:px-8" aria-label="Колонки канбан-доски">
      <div class="mx-auto flex min-h-full max-w-[1600px] items-start gap-4">
        <Column
          v-for="column in filteredColumns"
          :key="column.id"
          :column="column"
          @move-card="moveCard"
          @add-card="openNewCard"
          @edit-card="openCardEditor"
          @delete-card="deleteCard"
        />
        <button
          type="button"
          class="flex h-12 w-[300px] shrink-0 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-muted-foreground transition hover:border-primary hover:bg-primary/5 hover:text-primary"
          @click="$emit('add-column')"
        >
          <Icon name="lucide:plus" size="17" />
          Добавить колонку
        </button>
      </div>
    </section>

    <div
      v-if="isCreatingCard"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      @click.self="isCreatingCard = false"
    >
      <form
        class="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-xl"
        @submit.prevent="submitNewCard"
      >
        <h2 class="mb-4 text-lg font-semibold">Новая карточка</h2>
        <label class="mb-2 block text-sm font-medium" for="new-card-title">Название</label>
        <input
          id="new-card-title"
          v-model="newCardTitle"
          autofocus
          maxlength="180"
          required
          class="mb-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
          placeholder="Например, подготовить макет"
        />
        <label class="mb-2 block text-sm font-medium" for="new-card-column">Колонка</label>
        <select
          id="new-card-column"
          v-model="newCardColumnId"
          class="mb-5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        >
          <option v-for="column in columns" :key="column.id" :value="column.id">
            {{ column.name }}
          </option>
        </select>
        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="outline" @click="isCreatingCard = false"
            >Отмена
          </UiButton>
          <UiButton type="submit">Создать</UiButton>
        </div>
      </form>
    </div>

    <div
      v-if="editingCard"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      @click.self="editingCard = null"
    >
      <form
        class="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-xl"
        @submit.prevent="saveCard"
      >
        <h2 class="mb-4 text-lg font-semibold">Детали карточки</h2>
        <label class="mb-2 block text-sm font-medium" for="edit-card-title">Название</label>
        <input
          id="edit-card-title"
          v-model="editTitle"
          autofocus
          maxlength="180"
          required
          class="mb-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
        />
        <label class="mb-2 block text-sm font-medium" for="edit-card-description">Описание</label>
        <textarea
          id="edit-card-description"
          v-model="editDescription"
          rows="4"
          maxlength="5000"
          class="mb-5 w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary"
          placeholder="Добавьте описание..."
        />
        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="outline" @click="editingCard = null">Отмена</UiButton>
          <UiButton type="submit">Сохранить</UiButton>
        </div>
      </form>
    </div>
  </main>
</template>
