import { defineNuxtRouteMiddleware, navigateTo } from 'nuxt/app';

export default defineNuxtRouteMiddleware((to) => {
  if (to.path === '/login') {
    return;
  }

  const isAuthenticated = true;
  if (!isAuthenticated) {
    return navigateTo('/login');
  }
});
