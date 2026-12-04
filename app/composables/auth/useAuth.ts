import type { Router } from 'vue-router';
import { account } from '~/config/appwrite.ts';
import { useAuthStore } from '~/stores/auth.store.ts';

const isLoadingStore = useLoadingStore();
const authStore = useAuthStore();

/** Ends the current Appwrite session, clears local authentication state, and redirects to login. */
export const logout = async (router: Router) => {
  isLoadingStore.set(true);
  try {
    await account.deleteSession('current');
  } finally {
    authStore.clearAuth();
    await router.push('/login');
    isLoadingStore.set(false);
  }
};

/** Loads the current Appwrite user into the auth store, redirecting unauthenticated visitors. */
export const getAccount = async (router: Router) => {
  isLoadingStore.set(true);
  try {
    const user = await account.get();
    if (user) authStore.setAuth(user);
  } catch (error) {
    console.error(error);
    await router.push('/login');
  } finally {
    isLoadingStore.set(false);
  }
};
