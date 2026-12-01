import { defineNuxtRouteMiddleware, navigateTo } from 'nuxt/app';

export default defineNuxtRouteMiddleware((to) => {
  if (!to.params.workspaceSlug) {
    return navigateTo('/');
  }
});
