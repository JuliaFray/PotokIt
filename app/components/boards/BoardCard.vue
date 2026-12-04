<script lang="ts" setup>
import dayjs from 'dayjs';
import locale_ru from 'dayjs/locale/ru';
import relativeTime from 'dayjs/plugin/relativeTime';
import type { Board } from '~/types/workspace.types.ts';

dayjs.locale(locale_ru);
dayjs.extend(relativeTime);

const props = defineProps<{
  board: Board;
  workspaceSlug: string;
  canDelete?: boolean;
}>();

const emit = defineEmits<{
  delete: [board: Board];
}>();

const colorClasses: Record<Board['color'], string> = {
  violet: 'bg-violet-500',
  sky: 'bg-sky-500',
  emerald: 'bg-emerald-500',
  amber: 'bg-amber-500',
  rose: 'bg-rose-500',
};

const boardUrl = computed(
  () =>
    `/w/${encodeURIComponent(props.workspaceSlug)}/boards/${encodeURIComponent(props.board.slug)}`,
);
</script>

<template>
  <article
    class="group relative overflow-hidden rounded-xl border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg"
  >
    <div class="h-1.5" :class="colorClasses[board.color]" />
    <NuxtLink
      :to="boardUrl"
      class="block p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div class="mb-5 flex items-start justify-between gap-3">
        <div
          :class="[
            'grid size-11 place-items-center rounded-lg text-white',
            colorClasses[board.color],
          ]"
        >
          <Icon name="lucide:layout-dashboard" size="21" aria-hidden="true" />
        </div>
        <Icon
          name="lucide:arrow-up-right"
          size="18"
          class="text-muted-foreground transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </div>

      <h2 class="text-lg font-semibold group-hover:text-primary">{{ board.name }}</h2>
      <p class="mt-1 min-h-10 text-sm text-muted-foreground">
        {{ board.description || 'Откройте доску, чтобы посмотреть задачи команды.' }}
      </p>

      <div
        class="mt-5 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground"
      >
        <span class="inline-flex items-center gap-1.5">
          <Icon name="lucide:check-square" size="15" aria-hidden="true" />
          {{ board.cardsCount ?? 0 }} карточек
        </span>
        <span>{{ board.$updatedAt ? dayjs(board.$updatedAt).fromNow() : '' }}</span>
      </div>
    </NuxtLink>
    <button
      v-if="canDelete"
      type="button"
      class="absolute right-3 top-4 grid size-9 place-items-center rounded-md bg-card/90 text-muted-foreground transition hover:bg-red-500/10 hover:text-red-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
      :aria-label="`Удалить доску «${board.name}»`"
      @click="emit('delete', board)"
    >
      <Icon name="lucide:trash-2" size="17" aria-hidden="true" />
    </button>
  </article>
</template>
