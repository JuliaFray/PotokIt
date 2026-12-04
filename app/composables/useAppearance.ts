import { computed, onMounted, watch } from 'vue';

export type AppearanceTheme = 'light' | 'dark';
const THEME_STORAGE_KEY = 'potokit.theme.v1';

export function useAppearance() {
  const theme = useState<AppearanceTheme>('appearance-theme', () => 'light');

  const applyTheme = (value: AppearanceTheme) => {
    if (!import.meta.client) {
      return;
    }
    document.documentElement.classList.toggle('dark', value === 'dark');
    document.documentElement.style.colorScheme = value;
    localStorage.setItem(THEME_STORAGE_KEY, value);
  };

  const setTheme = (value: AppearanceTheme) => {
    theme.value = value;
    applyTheme(value);
  };

  onMounted(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'dark' || savedTheme === 'light') {
      theme.value = savedTheme;
    }
    applyTheme(theme.value);
  });

  watch(theme, (value) => applyTheme(value));

  return { theme: computed(() => theme.value), setTheme };
}
