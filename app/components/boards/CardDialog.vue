<script lang="ts" setup>
import type { BoardCard, BoardCardInput, BoardComment } from '~/types/board.types.ts';

const props = defineProps<{
  card: BoardCard | null;
  columnId: string;
  open: boolean;
}>();

const emit = defineEmits<{
  close: [];
  submit: [input: BoardCardInput, columnId: string, cardId?: string];
}>();

const authStore = useAuthStore();

const title = ref('');
const description = ref('');
const membersText = ref('');
const tagsText = ref('');
const comments = ref<BoardComment[]>([]);
const commentDraft = ref('');

watch(
  () => [props.open, props.card?.$id] as const,
  ([open]) => {
    if (!open) {
      return;
    }

    title.value = props.card?.title ?? '';
    description.value = props.card?.description ?? '';
    membersText.value = (props.card?.members ?? []).join(', ');
    tagsText.value = (props.card?.tags ?? []).join(', ');
    comments.value = [...(props.card?.comments ?? [])];
    commentDraft.value = '';
  },
  { immediate: true },
);

const splitList = (value: string) => {
  return [
    ...new Set(
      value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
};

const members = computed(() => splitList(membersText.value));
const tags = computed(() => splitList(tagsText.value));

const formatDate = (value?: string) => {
  if (!value) {
    return props.card ? '—' : 'Появится после сохранения';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('ru-RU', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
};

const addComment = () => {
  const body = commentDraft.value.trim();
  if (!body) {
    return;
  }

  comments.value.push({
    $id: globalThis.crypto?.randomUUID?.() ?? `comment-${Date.now()}`,
    author: authStore.user.name || authStore.user.email || 'Пользователь',
    body,
    $createdAt: new Date().toISOString(),
  });
  commentDraft.value = '';
};

const submit = () => {
  const cleanTitle = title.value.trim();
  if (!cleanTitle) {
    return;
  }

  emit(
    'submit',
    {
      title: cleanTitle,
      description: description.value.trim(),
      members: members.value,
      tags: tags.value,
      comments: comments.value,
    },
    props.columnId,
    props.card?.$id,
  );
};
</script>

<template>
  <div
    v-if="open"
    class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
    @click.self="emit('close')"
  >
    <form
      class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border bg-card p-5 shadow-xl sm:p-6"
      @submit.prevent="submit"
    >
      <div class="mb-5 flex items-start justify-between gap-4">
        <h2 class="text-lg font-semibold">
          {{ card ? 'Редактирование карточки' : 'Новая карточка' }}
        </h2>
        <button
          type="button"
          class="rounded p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
          aria-label="Закрыть"
          @click="emit('close')"
        >
          <Icon name="lucide:x" size="18" />
        </button>
      </div>

      <label class="mb-2 block text-sm font-medium" for="card-title">Название</label>
      <input
        id="card-title"
        v-model="title"
        autofocus
        maxlength="180"
        required
        class="mb-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
        placeholder="Название задачи"
      />

      <label class="mb-2 block text-sm font-medium" for="card-description">Описание</label>
      <textarea
        id="card-description"
        v-model="description"
        rows="3"
        maxlength="5000"
        class="mb-5 w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary"
        placeholder="Добавьте описание..."
      />

      <div
        class="mb-5 grid gap-3 rounded-lg border border-border bg-background/50 p-3 text-sm sm:grid-cols-2"
      >
        <div>
          <p class="text-xs text-muted-foreground">Создана</p>
          <p class="mt-1">{{ formatDate(card?.$createdAt) }}</p>
        </div>
        <div>
          <p class="text-xs text-muted-foreground">Последнее перемещение</p>
          <p class="mt-1">{{ formatDate(card?.movedAt) }}</p>
        </div>
      </div>

      <section class="mb-5" aria-labelledby="card-members-heading">
        <h3 id="card-members-heading" class="mb-2 flex items-center gap-2 text-sm font-medium">
          <Icon name="lucide:users" size="16" /> Участники
        </h3>
        <input
          v-model="membersText"
          class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
          placeholder="Имена или email через запятую"
        />
        <div v-if="members.length" class="mt-2 flex flex-wrap gap-2">
          <span
            v-for="member in members"
            :key="member"
            class="rounded-full bg-primary/15 px-2.5 py-1 text-xs text-primary"
            >{{ member }}</span
          >
        </div>
      </section>

      <section class="mb-5" aria-labelledby="card-tags-heading">
        <h3 id="card-tags-heading" class="mb-2 flex items-center gap-2 text-sm font-medium">
          <Icon name="lucide:tag" size="16" /> Метки
        </h3>
        <input
          v-model="tagsText"
          class="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
          placeholder="Метки через запятую"
        />
        <div v-if="tags.length" class="mt-2 flex flex-wrap gap-2">
          <span
            v-for="tag in tags"
            :key="tag"
            class="rounded-md border border-border bg-secondary px-2.5 py-1 text-xs"
            >{{ tag }}</span
          >
        </div>
      </section>

      <section class="mb-6" aria-labelledby="card-comments-heading">
        <h3 id="card-comments-heading" class="mb-3 flex items-center gap-2 text-sm font-medium">
          <Icon name="lucide:messages-square" size="16" /> Комментарии
          <span class="text-xs text-muted-foreground">{{ comments.length }}</span>
        </h3>

        <div v-if="comments.length" class="mb-3 max-h-40 space-y-3 overflow-y-auto">
          <article
            v-for="comment in comments"
            :key="comment.$id"
            class="rounded-lg border border-border bg-background p-3"
          >
            <div class="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-medium">{{ comment.author }}</span>
              <time class="text-muted-foreground" :datetime="comment.$createdAt">
                {{ formatDate(comment.$createdAt) }}
              </time>
            </div>
            <p class="whitespace-pre-wrap text-sm">{{ comment.body }}</p>
          </article>
        </div>

        <div class="flex items-start gap-2">
          <textarea
            v-model="commentDraft"
            rows="2"
            class="w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary"
            placeholder="Напишите комментарий..."
            @keydown.ctrl.enter.prevent="addComment"
          />
          <UiButton
            type="button"
            variant="outline"
            aria-label="Добавить комментарий"
            :disabled="!commentDraft.trim()"
            @click="addComment"
          >
            <Icon name="lucide:send" size="16" />
          </UiButton>
        </div>
        <p class="mt-1 text-xs text-muted-foreground">
          Новый комментарий сохранится вместе с карточкой.
        </p>
      </section>

      <div class="flex justify-end gap-2">
        <UiButton type="button" variant="outline" @click="emit('close')">Отмена</UiButton>
        <UiButton type="submit">{{ card ? 'Сохранить' : 'Создать карточку' }}</UiButton>
      </div>
    </form>
  </div>
</template>
