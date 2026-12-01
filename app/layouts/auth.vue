<script lang="ts" setup>
import Sidebar from '../components/layout/Sidebar.vue'
</script>

<template>
  <div class="grid min-h-screen place-items-center bg-background px-6">
    <main class="w-full max-w-md">
      <slot />
    </main>
  </div>
</template>
