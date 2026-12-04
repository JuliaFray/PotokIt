import { THEME_STORAGE_KEY } from '~/composables/useAppearance';

export default defineNuxtPlugin(() => {
  const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
  const theme = savedTheme === 'dark' ? 'dark' : 'light';
  document.documentElement.classList.toggle('dark', theme === 'dark');
  document.documentElement.style.colorScheme = theme;
});
