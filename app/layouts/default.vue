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
  <main v-else :class="{ grid: authStore.isAuth }">
    <LayoutSidebar v-if="authStore.isAuth" />
    <div class="min-w-0">
      <slot />
    </div>
  </main>
</template>

<style scoped>
.grid {
  display: grid;
  grid-template-columns: 1fr 6fr;
}
</style>
