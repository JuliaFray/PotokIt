import type { Router } from 'vue-router';
import { account } from '~/config/appwrite.ts';
import { useAuthStore } from '~/stores/auth.store.ts';

const isLoadingStore = useLoadingStore();
const authStore = useAuthStore();

export const logout = async (router: Router) => {
  console.log(router);
  isLoadingStore.set(true);
  await account.deleteSession('current');
  authStore.clearAuth();
  await router.push('/login');
  isLoadingStore.set(false);
};

export const getAccount = async (router: Router) => {
  isLoadingStore.set(true);
  try {
    const user = await account.get();
    if (user) {
      authStore.setAuth(user);
    }
  } catch (error) {
    console.error(error);
    router.push('/login');
  } finally {
    isLoadingStore.set(false);
  }
};
