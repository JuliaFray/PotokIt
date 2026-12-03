<script lang="ts" setup>
import type { CreateBoardInput } from '~/types/board.types.ts';
import { BoardColor } from '~/types/workspace.types.ts';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{
  close: [];
  create: [board: CreateBoardInput];
}>();

const colors: { value: BoardColor; label: string; className: string }[] = [
  { value: BoardColor.VIOLET, label: 'Фиолетовый', className: 'bg-violet-500' },
  { value: BoardColor.SKY, label: 'Голубой', className: 'bg-sky-500' },
  { value: BoardColor.EMERALD, label: 'Зелёный', className: 'bg-emerald-500' },
  { value: BoardColor.AMBER, label: 'Янтарный', className: 'bg-amber-500' },
  { value: BoardColor.ROSE, label: 'Розовый', className: 'bg-rose-500' },
];

const name = ref('');
const description = ref('');
const color = ref<BoardColor>(BoardColor.VIOLET);
const nameInput = ref<HTMLInputElement | null>(null);

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      name.value = '';
      description.value = '';
      color.value = BoardColor.VIOLET;
      nextTick(() => nameInput.value?.focus());
    }
  },
);

const close = () => {
  emit('close');
};

const submit = () => {
  const trimmedName = name.value.trim();
  if (!trimmedName) {
    return;
  }

  emit('create', {
    name: trimmedName,
    description: description.value.trim(),
    color: color.value,
  });
};
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4"
      @click.self="close"
      @keydown.esc="close"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-board-title"
        class="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-2xl"
      >
        <header class="mb-6 flex items-start justify-between gap-4">
          <div>
            <h2 id="create-board-title" class="text-xl font-semibold">Создать доску</h2>
            <p class="mt-1 text-sm text-muted-foreground">
              Задайте название и описание новой доски.
            </p>
          </div>
          <button
            type="button"
            class="rounded-md p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
            aria-label="Закрыть окно"
            @click="close"
          >
            <Icon name="lucide:x" size="20" />
          </button>
        </header>

        <form @submit.prevent="submit">
          <label for="board-name" class="mb-2 block text-sm font-medium">Название</label>
          <input
            id="board-name"
            ref="nameInput"
            v-model="name"
            required
            minlength="2"
            maxlength="80"
            placeholder="Например, Планирование продукта"
            class="mb-4 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />

          <label for="board-description" class="mb-2 block text-sm font-medium"
            >Описание <span class="font-normal text-muted-foreground">(необязательно)</span></label
          >
          <textarea
            id="board-description"
            v-model="description"
            rows="3"
            maxlength="500"
            placeholder="Для чего нужна эта доска?"
            class="mb-5 w-full resize-y rounded-md border border-input bg-background p-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
          />

          <fieldset class="mb-7">
            <legend class="mb-3 text-sm font-medium">Цвет доски</legend>
            <div class="flex items-center gap-3">
              <button
                v-for="item in colors"
                :key="item.value"
                type="button"
                :aria-label="item.label"
                :aria-pressed="color === item.value"
                :class="[
                  'size-8 rounded-full ring-offset-2 ring-offset-card transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  item.className,
                  color === item.value ? 'ring-2 ring-primary' : '',
                ]"
                @click="color = item.value"
              />
            </div>
          </fieldset>

          <footer class="flex justify-end gap-2">
            <UiButton type="button" variant="outline" @click="close">Отмена</UiButton>
            <UiButton type="submit" :disabled="name.trim().length < 2">Создать доску</UiButton>
          </footer>
        </form>
      </section>
    </div>
  </Teleport>
</template>
