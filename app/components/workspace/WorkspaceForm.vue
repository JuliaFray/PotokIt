<script setup lang="ts">
import type { Workspace } from '~/types/workspace.types.ts';

const props = defineProps<{
  workspace?: Workspace | null;
}>();

const emit = defineEmits<{
  save: [name: string];
  cancel: [];
}>();

const name = ref(props.workspace?.name ?? '');
const error = ref('');
const isEditing = computed(() => Boolean(props.workspace));

watch(
  () => props.workspace,
  (workspace) => {
    name.value = workspace?.name ?? '';
    error.value = '';
  },
);

const submit = () => {
  const value = name.value.trim();
  if (!value) {
    error.value = 'Введите название рабочего пространства.';
    return;
  }

  emit('save', value);
};
</script>

<template>
  <form class="space-y-5" @submit.prevent="submit">
    <div>
      <label for="workspace-name" class="mb-2 block text-sm font-medium">Название</label>
      <input
        id="workspace-name"
        v-model="name"
        autofocus
        maxlength="60"
        required
        placeholder="Например, Команда продукта"
        class="h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
        :aria-invalid="Boolean(error)"
        aria-describedby="workspace-name-error"
      />
      <p v-if="error" id="workspace-name-error" class="mt-2 text-sm text-red-400" role="alert">
        {{ error }}
      </p>
      <p v-else class="mt-2 text-xs text-muted-foreground">Название можно изменить позже.</p>
    </div>

    <div class="flex justify-end gap-3">
      <UiButton type="button" variant="outline" @click="emit('cancel')">Отмена</UiButton>
      <UiButton type="submit">{{ isEditing ? 'Сохранить' : 'Создать пространство' }}</UiButton>
    </div>
  </form>
</template>
