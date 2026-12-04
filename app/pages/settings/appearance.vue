<script lang="ts" setup>
const { theme, setTheme } = useAppearance();

useHead({ title: 'Оформление — общие настройки' });
</script>

<template>
  <div class="max-w-2xl">
    <div class="mb-6">
      <h2 class="text-xl font-semibold">Оформление</h2>
      <p class="mt-1 text-sm text-muted-foreground">Выберите тему интерфейса приложения.</p>
    </div>
    <fieldset class="grid gap-3 sm:grid-cols-2">
      <legend class="sr-only">Тема приложения</legend>
      <button
        type="button"
        class="flex min-h-28 items-center gap-4 rounded-xl border border-border bg-background p-4 text-left transition hover:border-primary"
        :class="{ 'border-primary ring-2 ring-primary/20': theme === 'light' }"
        :aria-pressed="theme === 'light'"
        @click="setTheme('light')"
      >
        <span
          class="grid size-12 place-items-center rounded-lg border border-border bg-white text-amber-500 shadow-sm"
        >
          <Icon name="lucide:sun" size="22" aria-hidden="true" />
        </span>
        <span>
          <strong class="block text-sm">Светлая</strong>
          <span class="mt-1 block text-xs text-muted-foreground"
            >Светлый фон и контрастный текст</span
          >
        </span>
        <Icon
          v-if="theme === 'light'"
          name="lucide:circle-check"
          size="18"
          class="ml-auto text-primary"
          aria-hidden="true"
        />
      </button>
      <button
        type="button"
        class="flex min-h-28 items-center gap-4 rounded-xl border border-border bg-background p-4 text-left transition hover:border-primary"
        :class="{ 'border-primary ring-2 ring-primary/20': theme === 'dark' }"
        :aria-pressed="theme === 'dark'"
        @click="setTheme('dark')"
      >
        <span
          class="grid size-12 place-items-center rounded-lg border border-slate-700 bg-slate-900 text-indigo-300 shadow-sm"
        >
          <Icon name="lucide:moon" size="22" aria-hidden="true" />
        </span>
        <span>
          <strong class="block text-sm">Тёмная</strong>
          <span class="mt-1 block text-xs text-muted-foreground"
            >Тёмный фон с мягкими акцентами</span
          >
        </span>
        <Icon
          v-if="theme === 'dark'"
          name="lucide:circle-check"
          size="18"
          class="ml-auto text-primary"
          aria-hidden="true"
        />
      </button>
    </fieldset>
  </div>
</template>
