<script lang="ts" setup>
import type { BoardPanel } from '~/types/board.types.ts';

const props = defineProps<{
  open: boolean;
  boardName: string;
  panels: BoardPanel[];
  currentPanelId: string;
  currentColumnId: string;
}>();
const emit = defineEmits<{
  close: [];
  save: [panelId: string, columnId: string];
}>();

const expandedPanels = ref<string[]>([]);
const selected = ref('');

watch(
  () => [props.open, props.currentPanelId, props.currentColumnId] as const,
  ([open, panelId, columnId]) => {
    if (!open) return;
    expandedPanels.value = panelId ? [panelId] : [];
    selected.value = panelId && columnId ? `${panelId}:${columnId}` : '';
  },
  { immediate: true },
);

const togglePanel = (panelId: string) => {
  expandedPanels.value = expandedPanels.value.includes(panelId)
    ? expandedPanels.value.filter((id) => id !== panelId)
    : [...expandedPanels.value, panelId];
};
const save = () => {
  const separator = selected.value.indexOf(':');
  if (separator < 1) return;
  emit('save', selected.value.slice(0, separator), selected.value.slice(separator + 1));
};
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-black/60 p-4" @click.self="emit('close')" @keydown.esc="emit('close')">
      <section role="dialog" aria-modal="true" aria-labelledby="move-card-title" class="w-full max-w-lg rounded-xl border border-border bg-card p-5 shadow-2xl sm:p-6">
        <header class="mb-4">
          <h2 id="move-card-title" class="text-lg font-semibold">Переместить задачу</h2>
          <p class="mt-1 text-sm text-muted-foreground">Выберите колонку в структуре доски «{{ boardName }}».</p>
        </header>

        <div class="max-h-[55vh] overflow-y-auto rounded-lg border border-border p-2">
          <div class="flex items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold">
            <Icon name="lucide:layout-dashboard" size="16" class="text-primary" />{{ boardName }}
          </div>
          <div v-for="panel in [...panels].sort((a, b) => a.position - b.position)" :key="panel.id">
            <div class="flex items-center gap-1 rounded-md hover:bg-secondary">
              <button type="button" class="grid size-8 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground" :aria-label="expandedPanels.includes(panel.id) ? `Свернуть панель ${panel.name}` : `Раскрыть панель ${panel.name}`" :aria-expanded="expandedPanels.includes(panel.id)" @click="togglePanel(panel.id)">
                <Icon :name="expandedPanels.includes(panel.id) ? 'lucide:chevron-down' : 'lucide:chevron-right'" size="15" />
              </button>
              <button type="button" class="flex min-h-9 flex-1 items-center gap-2 pr-2 text-left text-sm" @click="togglePanel(panel.id)">
                <Icon name="lucide:layers-2" size="15" class="text-muted-foreground" />{{ panel.name }}
              </button>
            </div>
            <div v-if="expandedPanels.includes(panel.id)" class="ml-7 border-l border-border pl-3">
              <label v-for="column in [...panel.columns].sort((a, b) => a.position - b.position)" :key="column.id" class="flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm transition hover:bg-secondary" :class="{ 'bg-primary/10 text-primary': selected === `${panel.id}:${column.id}` }">
                <input v-model="selected" type="radio" name="card-destination" :value="`${panel.id}:${column.id}`" class="size-4 accent-primary" />
                <Icon name="lucide:columns-3" size="14" class="text-muted-foreground" />
                <span class="truncate">{{ column.name }}</span>
              </label>
              <p v-if="!panel.columns.length" class="px-2 py-2 text-xs text-muted-foreground">В панели нет колонок.</p>
            </div>
          </div>
        </div>

        <footer class="mt-5 flex justify-end gap-2">
          <UiButton type="button" variant="outline" @click="emit('close')">Отмена</UiButton>
          <UiButton type="button" :disabled="!selected" @click="save">Сохранить</UiButton>
        </footer>
      </section>
    </div>
  </Teleport>
</template>
