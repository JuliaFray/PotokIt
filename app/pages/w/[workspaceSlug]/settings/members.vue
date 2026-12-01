<script lang="ts" setup>
definePageMeta({ middleware: ['auth', 'workspace'] });
</script>

<template>
  <section class="p-8">
    <h1 class="mb-6 text-3xl font-bold">Участники workspace</h1>
    <div class="rounded-lg border border-border bg-card p-5">
      <div class="flex items-center justify-between">
        <div>
          <p class="font-medium">Julia Fray</p>
          <p class="text-sm text-muted-foreground">Owner</p>
        </div>
        <UiButton variant="outline">Управлять</UiButton>
      </div>
    </div>
  </section>
</template>
