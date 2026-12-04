<script lang="ts" setup>
const route = useRoute();
const tabs = [
  { label: 'Профиль', to: '/settings/profile', icon: 'lucide:user-round' },
  { label: 'Оформление', to: '/settings/appearance', icon: 'lucide:palette' },
];

useHead({ title: 'Общие настройки' });
</script>

<template>
  <main class="min-h-screen px-5 py-8 sm:px-8 sm:py-12">
    <div class="mx-auto max-w-6xl">
      <header class="mb-8">
        <p class="mb-2 text-sm font-medium text-primary">Настройки аккаунта</p>
        <h1 class="text-3xl font-bold tracking-tight sm:text-4xl">Общие настройки</h1>
        <p class="mt-2 text-muted-foreground">Управляйте профилем и оформлением приложения.</p>
      </header>

      <div class="grid gap-8 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav
          class="grid h-fit gap-1 rounded-xl border border-border bg-card p-2"
          aria-label="Общие настройки"
        >
          <NuxtLink
            v-for="tab in tabs"
            :key="tab.to"
            :to="tab.to"
            class="flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            :class="{
              'bg-primary/10 text-primary hover:bg-primary/10 hover:text-primary':
                route.path === tab.to,
            }"
            :aria-current="route.path === tab.to ? 'page' : undefined"
          >
            <Icon :name="tab.icon" size="17" aria-hidden="true" />
            {{ tab.label }}
          </NuxtLink>
        </nav>

        <section class="min-w-0 rounded-xl border border-border bg-card p-5 sm:p-8">
          <NuxtPage />
        </section>
      </div>
    </div>
  </main>
</template>
