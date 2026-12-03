<script lang="ts" setup>
import type { Board } from '~/types/workspace.types.ts';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import locale_ru from 'dayjs/locale/ru';

dayjs.locale(locale_ru);
dayjs.extend(relativeTime);

const props = defineProps<{
  board: Board;
  workspaceSlug: string;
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
  <NuxtLink
    :to="boardUrl"
    class="group overflow-hidden rounded-xl border border-border bg-card transition duration-200 hover:-translate-y-0.5 hover:border-primary/60 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
  >
    <div class="h-1.5" :class="colorClasses[board.color]" />
    <div class="p-5">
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
          {{ board.cardsCount }} карточек
        </span>
        <span>{{ dayjs(board.$updatedAt).fromNow() }}</span>
      </div>
    </div>
  </NuxtLink>
</template>
