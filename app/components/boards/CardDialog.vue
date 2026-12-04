<script lang="ts" setup>
import { computed, ref } from 'vue';
import type { BoardCard, BoardCardInput, BoardComment } from '~/types/board.types.ts';
import { workspaceMemberList } from '~/composables/workspace/useWorkspacePermissions.ts';
import { useWorkspaces } from '~/composables/workspace/useWorkspaces.ts';

const props = defineProps<{
  card: BoardCard | null;
  columnId: string;
  open: boolean;
  availableTags?: string[];
}>();

const emit = defineEmits<{
  close: [];
  submit: [input: BoardCardInput, columnId: string, cardId?: string];
}>();

const route = useRoute();
const authStore = useAuthStore();
const { workspaces } = useWorkspaces();
const workspace = computed(() =>
  workspaces.value.find((item) => item.slug === String(route.params.workspaceSlug)),
);
const availableMembers = computed(() => {
  const ownerEmail = workspace.value?.userOwner.trim().toLocaleLowerCase('en-US');
  const members = workspace.value ? workspaceMemberList(workspace.value) : [];
  const candidates = [
    ...(workspace.value?.userOwner ? [{ email: workspace.value.userOwner, role: 'Владелец' }] : []),
    ...members.map((member) => ({ email: member.email, role: member.role })),
  ];
  const seen = new Set<string>();
  return candidates
    .filter((member) => {
      const email = member.email.trim().toLocaleLowerCase('en-US');
      if (!email || seen.has(email)) {
        return false;
      }
      seen.add(email);
      return true;
    })
    .map((member) => ({
      ...member,
      label:
        member.email.trim().toLocaleLowerCase('en-US') === ownerEmail
          ? 'Владелец'
          : String(member.role),
    }));
});

const title = ref('');
const description = ref('');
const members = ref<string[]>([]);
const tags = ref<string[]>([]);
const tagSearch = ref('');
const tagMenuOpen = ref(false);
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
    members.value = [...(props.card?.members ?? [])];
    tags.value = [...(props.card?.tags ?? [])];
    tagSearch.value = '';
    tagMenuOpen.value = false;
    comments.value = [...(props.card?.comments ?? [])];
    commentDraft.value = '';
  },
  { immediate: true },
);

const tagOptions = computed(() => {
  const query = tagSearch.value.trim().toLocaleLowerCase('ru');
  return [...new Set(props.availableTags ?? [])]
    .filter((tag) => !tags.value.includes(tag))
    .filter((tag) => !query || tag.toLocaleLowerCase('ru').includes(query))
    .sort((a, b) => a.localeCompare(b, 'ru'));
});
const canCreateTag = computed(() => {
  const value = tagSearch.value.trim();
  return Boolean(
    value &&
      !tags.value.some((tag) => tag.toLocaleLowerCase('ru') === value.toLocaleLowerCase('ru')) &&
      !(props.availableTags ?? []).some(
        (tag) => tag.toLocaleLowerCase('ru') === value.toLocaleLowerCase('ru'),
      ),
  );
});
const selectedMembersLabel = computed(() =>
  members.value.length ? `Выбрано: ${members.value.length}` : 'Выберите участников',
);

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

const addTag = (tag: string) => {
  const cleanTag = tag.trim();
  if (
    !cleanTag ||
    tags.value.some((item) => item.toLocaleLowerCase('ru') === cleanTag.toLocaleLowerCase('ru'))
  ) {
    return;
  }
  tags.value.push(cleanTag);
  tagSearch.value = '';
  tagMenuOpen.value = false;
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
    class="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/60 p-3 sm:p-6"
    @click.self="emit('close')"
  >
    <form
      class="my-auto grid max-h-[92vh] w-full max-w-5xl grid-cols-1 grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-xl border border-border bg-card shadow-2xl lg:grid-cols-2"
      @submit.prevent="submit"
    >
      <header
        class="col-span-full flex justify-start gap-2 border-b border-border bg-card px-5 py-4 sm:px-7"
      >
        <div class="flex w-full justify-between items-center gap-2">
          <div class="flex w-full justify-start items-center gap-2">
            <label class="block text-sm font-medium" for="card-title">Название</label>
            <input
              id="card-title"
              v-model="title"
              autofocus
              maxlength="180"
              required
              class="rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
              placeholder="Название задачи"
            />
          </div>

          <button
            type="button"
            class="grid size-8 place-items-center rounded-md text-muted-foreground transition hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Закрыть карточку"
            @click="emit('close')"
          >
            <Icon name="lucide:x" size="18" />
          </button>
        </div>
      </header>

      <section class="min-h-0 overflow-y-auto p-5 sm:p-7" aria-label="Данные задачи">
        <!--        <div class="mb-6">-->
        <!--          <p class="mb-1 text-xs font-medium uppercase tracking-wide text-primary">-->
        <!--            {{ card ? 'Карточка задачи' : 'Новая задача' }}-->
        <!--          </p>-->
        <!--          <h2 class="text-xl font-semibold">-->
        <!--            {{ card ? 'Редактирование карточки' : 'Новая карточка' }}-->
        <!--          </h2>-->
        <!--        </div>-->

        <!--        <label class="mb-2 block text-sm font-medium" for="card-title">Название</label>-->
        <!--        <input-->
        <!--          id="card-title"-->
        <!--          v-model="title"-->
        <!--          autofocus-->
        <!--          maxlength="180"-->
        <!--          required-->
        <!--          class="mb-5 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"-->
        <!--          placeholder="Название задачи"-->
        <!--        />-->

        <div
          class="grid gap-3 rounded-lg border border-border bg-background/50 p-3 text-sm sm:grid-cols-2 mb-4"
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

        <section class="mb-6" aria-labelledby="card-members-heading">
          <h3 id="card-members-heading" class="mb-2 flex items-center gap-2 text-sm font-medium">
            <Icon name="lucide:users" size="16" /> Участники
          </h3>
          <details class="group relative">
            <summary
              class="flex h-10 cursor-pointer list-none items-center justify-between rounded-md border border-input bg-background px-3 text-sm outline-none hover:border-primary focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>{{ selectedMembersLabel }}</span>
              <Icon
                name="lucide:chevron-down"
                size="16"
                class="text-muted-foreground transition group-open:rotate-180"
              />
            </summary>
            <div
              class="mt-2 max-h-52 overflow-y-auto rounded-md border border-border bg-background p-2 shadow-lg"
            >
              <label
                v-for="member in availableMembers"
                :key="member.email"
                class="flex cursor-pointer items-center gap-3 rounded px-2 py-2 text-sm hover:bg-secondary"
              >
                <input
                  v-model="members"
                  type="checkbox"
                  :value="member.email"
                  class="size-4 accent-primary"
                />
                <span class="min-w-0 flex-1 truncate">{{ member.email }}</span>
                <span class="text-xs text-muted-foreground">{{ member.label }}</span>
              </label>
              <p v-if="!availableMembers.length" class="px-2 py-3 text-sm text-muted-foreground">
                В рабочем пространстве пока нет участников.
              </p>
            </div>
          </details>
          <div v-if="members.length" class="mt-2 flex flex-wrap gap-2">
            <span
              v-for="member in members"
              :key="member"
              class="inline-flex max-w-full items-center gap-1 rounded-full bg-primary/15 py-1 pl-2.5 pr-1 text-xs text-primary"
            >
              <span class="truncate">{{ member }}</span>
              <button
                type="button"
                class="grid size-5 shrink-0 place-items-center rounded-full hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                :aria-label="`Удалить участника ${member}`"
                @click="members = members.filter((item) => item !== member)"
              >
                <Icon name="lucide:x" size="13" />
              </button>
            </span>
          </div>
        </section>

        <section class="mb-6" aria-labelledby="card-tags-heading">
          <h3 id="card-tags-heading" class="mb-2 flex items-center gap-2 text-sm font-medium">
            <Icon name="lucide:tag" size="16" /> Метки
          </h3>
          <div class="relative">
            <div class="flex gap-2">
              <input
                v-model="tagSearch"
                class="h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm outline-none focus:border-primary"
                placeholder="Найти или создать метку"
                role="combobox"
                aria-label="Найти или создать метку"
                :aria-expanded="tagMenuOpen"
                aria-controls="card-tag-options"
                @focus="tagMenuOpen = true"
                @keydown.enter.prevent="
                  canCreateTag ? addTag(tagSearch) : tagOptions[0] && addTag(tagOptions[0])
                "
                @keydown.esc="tagMenuOpen = false"
              />
              <button
                type="button"
                class="grid size-10 shrink-0 place-items-center rounded-md border border-input bg-background text-muted-foreground hover:text-foreground"
                :aria-label="tagMenuOpen ? 'Скрыть метки' : 'Показать метки'"
                @click="tagMenuOpen = !tagMenuOpen"
              >
                <Icon name="lucide:chevron-down" size="16" />
              </button>
            </div>
            <div
              v-if="tagMenuOpen"
              id="card-tag-options"
              class="absolute z-20 mt-2 max-h-48 w-full overflow-y-auto rounded-md border border-border bg-background p-1 shadow-lg"
              role="listbox"
              aria-label="Доступные метки"
            >
              <button
                v-for="tag in tagOptions"
                :key="tag"
                type="button"
                class="flex w-full items-center justify-between rounded px-3 py-2 text-left text-sm hover:bg-secondary"
                role="option"
                @click="addTag(tag)"
              >
                <span>{{ tag }}</span>
                <Icon name="lucide:plus" size="15" class="text-muted-foreground" />
              </button>
              <button
                v-if="canCreateTag"
                type="button"
                class="flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-primary hover:bg-secondary"
                @click="addTag(tagSearch)"
              >
                <Icon name="lucide:plus" size="15" />
                Добавить новую метку «{{ tagSearch.trim() }}»
              </button>
              <p
                v-if="!tagOptions.length && !canCreateTag"
                class="px-3 py-2 text-sm text-muted-foreground"
              >
                {{
                  availableTags?.length ? 'Все метки уже выбраны.' : 'Введите название новой метки.'
                }}
              </p>
            </div>
          </div>
          <div v-if="tags.length" class="mt-2 flex flex-wrap gap-2">
            <span
              v-for="tag in tags"
              :key="tag"
              class="inline-flex items-center gap-1 rounded-full border border-border bg-secondary py-1 pl-2.5 pr-1 text-xs"
            >
              {{ tag }}
              <button
                type="button"
                class="grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                :aria-label="`Удалить метку ${tag}`"
                @click="tags = tags.filter((item) => item !== tag)"
              >
                <Icon name="lucide:x" size="13" />
              </button>
            </span>
          </div>
        </section>

        <label class="mb-2 block text-sm font-medium" for="card-description">Описание</label>
        <textarea
          id="card-description"
          v-model="description"
          rows="5"
          maxlength="5000"
          class="w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none focus:border-primary"
          placeholder="Добавьте описание..."
        />
      </section>

      <section
        class="flex min-h-0 flex-col border-t border-border bg-background/30 p-5 sm:p-7 lg:border-l lg:border-t-0"
        aria-labelledby="card-comments-heading"
      >
        <div class="mb-4 flex items-center justify-between gap-3">
          <h3 id="card-comments-heading" class="flex items-center gap-2 text-sm font-semibold">
            <Icon name="lucide:messages-square" size="17" /> Комментарии
          </h3>
          <span class="rounded-full bg-secondary px-2.5 py-1 text-xs text-muted-foreground">
            {{ comments.length }}
          </span>
        </div>

        <div v-if="comments.length" class="min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
          <article
            v-for="comment in comments"
            :key="comment.$id"
            class="rounded-lg border border-border bg-card p-3"
          >
            <div class="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-medium">{{ comment.author }}</span>
              <time class="text-muted-foreground" :datetime="comment.$createdAt">
                {{ formatDate(comment.$createdAt) }}
              </time>
            </div>
            <p class="whitespace-pre-wrap text-sm">{{ comment.body }}</p>
          </article>
        </div>
        <div
          v-else
          class="grid flex-1 place-items-center rounded-lg border border-dashed border-border px-4 py-8 text-center"
        >
          <div>
            <Icon
              name="lucide:messages-square"
              size="25"
              class="mx-auto mb-2 text-muted-foreground"
            />
            <p class="text-sm font-medium">Комментариев пока нет</p>
            <p class="mt-1 text-xs text-muted-foreground">Оставьте первый комментарий к задаче.</p>
          </div>
        </div>

        <div class="mt-4 flex items-end gap-2 border-t border-border pt-4">
          <textarea
            v-model="commentDraft"
            rows="3"
            class="w-full resize-y rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-primary"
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
        <p class="mt-2 text-xs text-muted-foreground">
          Новый комментарий сохранится вместе с карточкой. Ctrl + Enter — отправить.
        </p>
      </section>

      <footer
        class="col-span-full flex justify-end gap-2 border-t border-border bg-card px-5 py-4 sm:px-7"
      >
        <UiButton type="button" variant="outline" @click="emit('close')">Отмена</UiButton>
        <UiButton type="submit">{{ card ? 'Сохранить' : 'Создать карточку' }}</UiButton>
      </footer>
    </form>
  </div>
</template>
