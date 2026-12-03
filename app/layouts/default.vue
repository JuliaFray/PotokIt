<script lang="ts" setup>
import { getAccount } from '~/composables/auth/useAuth.ts';

const isLoadingStore = useLoadingStore();
const authStore = useAuthStore();
const router = useRouter();

onMounted(async () => {
  await getAccount(router);
});
</script>

<template>
  <LayoutLoader v-if="isLoadingStore.isLoading" />
  <main v-else class="app-shell" :class="{ 'app-shell--authenticated': authStore.isAuth }">
    <LayoutSidebar v-if="authStore.isAuth" />
    <div class="app-content">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  background: var(--background);
}

.app-shell--authenticated {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr);
}

.app-content {
  min-width: 0;
}

@media (max-width: 760px) {
  .app-shell--authenticated {
    grid-template-columns: 1fr;
  }
}
</style>
