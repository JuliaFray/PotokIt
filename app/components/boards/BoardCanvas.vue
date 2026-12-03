<script lang="ts" setup>
import { computed } from 'vue';
import { useBoard } from '~/composables/board/useBoard.ts';
import { useBoardCard } from '~/composables/card/useBoardCard.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';
import type { BoardCard, BoardCardInput, BoardComment } from '~/types/board.types.ts';
import Column from './Column.vue';

const route = useRoute();
const props = defineProps<{ boardSlug: string }>();
const workspaceSlug = computed(() => String(route.params.workspaceSlug));
const boardSlugRef = toRef(props, 'boardSlug');
const { workspaces } = useWorkspaces();
const workspaceIdRef = computed(
  () => workspaces.value.find((workspace) => workspace.slug === workspaceSlug.value)?.$id ?? '',
);
const { boards } = useBoard(workspaceIdRef);
const boardRef = computed(() => boards.value.find((board) => board.slug === boardSlugRef.value));
const boardIdRef = computed(() => boardRef.value?.$id ?? '');

const { columns, moveCard, addCard, updateCard, deleteCard, renameBoard } = useBoardCard(boardIdRef);
const authStore = useAuthStore();

const search = ref('');
const isCreatingCard = ref(false);
const newCardColumnId = ref('');
const editingCard = ref<BoardCard | null>(null);
const editTitle = ref('');
const editDescription = ref('');
const editMembers = ref('');
const editTags = ref('');
const editComments = ref<BoardComment[]>([]);
const commentDraft = ref('');
const boardTitle = ref('');
const isRenamingBoard = ref(false);
const isCardDialogOpen = computed(() => isCreatingCard.value || Boolean(editingCard.value));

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

function openNewCard(columnId = columns.value[0]?.id ?? '') {
  newCardColumnId.value = columnId;
  editingCard.value = null;
  editTitle.value = '';
  editDescription.value = '';
  editMembers.value = '';
  editTags.value = '';
  editComments.value = [];
  commentDraft.value = '';
  isCreatingCard.value = true;
}

function openCardEditor(card: BoardCard) {
  isCreatingCard.value = false;
  editingCard.value = card;
  editTitle.value = card.title;
  editDescription.value = card.description ?? '';
  editMembers.value = (card.members ?? []).join(', ');
  editTags.value = (card.tags ?? []).join(', ');
  editComments.value = [...(card.comments ?? [])];
  commentDraft.value = '';
}

function splitList(value: string) {
  return [...new Set(value.split(',').map((item) => item.trim()).filter(Boolean))];
}

function addComment() {
  const body = commentDraft.value.trim();
  if (!body) return;
  editComments.value.push({
    id: globalThis.crypto?.randomUUID?.() ?? `comment-${Date.now()}`,
    author: authStore.user.name || authStore.user.email || 'Пользователь',
    body,
    createdAt: new Date().toISOString(),
  });
  commentDraft.value = '';
}

async function saveCard() {
  const title = editTitle.value.trim();
  if (!title) return;

  const input: BoardCardInput = {
    title,
    description: editDescription.value.trim(),
    members: splitList(editMembers.value),
    tags: splitList(editTags.value),
    comments: editComments.value,
  };

  if (editingCard.value) {
    await updateCard(editingCard.value.$id, input);
  } else {
    await addCard(newCardColumnId.value, input);
  }

  isCreatingCard.value = false;
  editingCard.value = null;
}

function formatDate(value?: string) {
  if (!value) return 'Появится после сохранения';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function saveBoardTitle() {
  const nextTitle = boardTitle.value.trim();
  if (nextTitle) void renameBoard(nextTitle);
  isRenamingBoard.value = false;
}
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
                @click="boardTitle = `${boardRef?.name}`; isRenamingBoard = true"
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
              <Icon name="lucide:search" size="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input v-model="search" type="search" placeholder="Найти карточку..." class="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm outline-none focus:border-primary" />
            </label>
            <UiButton variant="outline" class="gap-2" @click="openNewCard()">
              <Icon name="lucide:plus" size="16" /> Добавить карточку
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
        <button type="button" class="flex h-12 w-[300px] shrink-0 items-center justify-center gap-2 rounded-xl border border-dashed border-border text-sm text-muted-foreground transition hover:border-primary hover:bg-primary/5 hover:text-primary" @click="$emit('add-column')">
          <Icon name="lucide:plus" size="17" /> Добавить колонку
        </button>
      </div>
    </section>

    <div v-if="isCardDialogOpen" class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" @click.self="isCreatingCard = false; editingCard = null">
      <form class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-xl sm:p-6" @submit.prevent="saveCard">
        <div class="mb-5 flex items-start justify-between gap-4">
          <h2 class="text-lg font-semibold">{{ editingCard ? 'Редактирование карточки' : 'Новая карточка' }}</h2>
          <button type="button" class="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground" aria-label="Закрыть" @click="isCreatingCard = false; editingCard = null">
            <Icon name="lucide:x" size="18" />
          </button>
        </div>

        <label class="mb-2 block text-sm font-medium" for="card-title">Название</label>
        <input id="card-title" v-model="editTitle" autofocus maxlength="180" required class="mb-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary" placeholder="Название задачи" />

        <label class="mb-2 block text-sm font-medium" for="card-description">Описание</label>
        <textarea id="card-description" v-model="editDescription" rows="3" maxlength="5000" class="mb-5 w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary" placeholder="Добавьте описание..." />

        <div class="mb-5 grid gap-3 rounded-lg border border-border bg-background/50 p-3 text-sm sm:grid-cols-2">
          <div>
            <p class="text-xs text-muted-foreground">Создана</p>
            <p class="mt-1">{{ formatDate(editingCard?.$createdAt) }}</p>
          </div>
          <div>
            <p class="text-xs text-muted-foreground">Последнее перемещение</p>
            <p class="mt-1">{{ formatDate(editingCard?.movedAt) }}</p>
          </div>
        </div>

        <section class="mb-5" aria-labelledby="card-members-heading">
          <h3 id="card-members-heading" class="mb-2 flex items-center gap-2 text-sm font-medium"><Icon name="lucide:users" size="16" /> Участники</h3>
          <input v-model="editMembers" class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary" placeholder="Имена или email через запятую" />
          <div v-if="splitList(editMembers).length" class="mt-2 flex flex-wrap gap-2">
            <span v-for="member in splitList(editMembers)" :key="member" class="rounded-full bg-primary/15 px-2.5 py-1 text-xs text-primary">{{ member }}</span>
          </div>
        </section>

        <section class="mb-5" aria-labelledby="card-tags-heading">
          <h3 id="card-tags-heading" class="mb-2 flex items-center gap-2 text-sm font-medium"><Icon name="lucide:tag" size="16" /> Метки</h3>
          <input v-model="editTags" class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary" placeholder="Метки через запятую" />
          <div v-if="splitList(editTags).length" class="mt-2 flex flex-wrap gap-2">
            <span v-for="tag in splitList(editTags)" :key="tag" class="rounded-md border border-border bg-secondary px-2.5 py-1 text-xs">{{ tag }}</span>
          </div>
        </section>

        <section class="mb-6" aria-labelledby="card-comments-heading">
          <h3 id="card-comments-heading" class="mb-3 flex items-center gap-2 text-sm font-medium"><Icon name="lucide:messages-square" size="16" /> Комментарии <span class="text-xs text-muted-foreground">{{ editComments.length }}</span></h3>
          <div v-if="editComments.length" class="mb-3 max-h-40 space-y-3 overflow-y-auto">
            <article v-for="comment in editComments" :key="comment.id" class="rounded-lg border border-border bg-background p-3">
              <div class="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span class="font-medium">{{ comment.author }}</span>
                <time class="text-muted-foreground" :datetime="comment.createdAt">{{ formatDate(comment.createdAt) }}</time>
              </div>
              <p class="whitespace-pre-wrap text-sm">{{ comment.body }}</p>
            </article>
          </div>
          <div class="flex items-start gap-2">
            <textarea v-model="commentDraft" rows="2" class="w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary" placeholder="Напишите комментарий..." @keydown.ctrl.enter.prevent="addComment" />
            <UiButton type="button" variant="outline" aria-label="Добавить комментарий" :disabled="!commentDraft.trim()" @click="addComment"><Icon name="lucide:send" size="16" /></UiButton>
          </div>
          <p class="mt-1 text-xs text-muted-foreground">Новый комментарий сохранится вместе с карточкой.</p>
        </section>

        <div class="flex justify-end gap-2">
          <UiButton type="button" variant="outline" @click="isCreatingCard = false; editingCard = null">Отмена</UiButton>
          <UiButton type="submit">{{ editingCard ? 'Сохранить' : 'Создать карточку' }}</UiButton>
        </div>
      </form>
    </div>
  </main>
</template>
