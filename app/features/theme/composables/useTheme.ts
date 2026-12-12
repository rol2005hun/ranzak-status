import type { ThemeId, ThemeOption } from '../types/theme.types';

export const THEME_OPTIONS: ThemeOption[] = [
  { id: 'dark', label: 'Dark', icon: 'ph:moon-fill', dark: true },
  { id: 'default', label: 'Light', icon: 'ph:sun-fill', dark: false },
  { id: 'ocean', label: 'Ocean', icon: 'ph:waves-fill', dark: false },
  { id: 'rose', label: 'Rose', icon: 'ph:flower-lotus-fill', dark: false },
  { id: 'forest', label: 'Forest', icon: 'ph:tree-evergreen-fill', dark: true },
  { id: 'sunset', label: 'Sunset', icon: 'ph:sun-horizon-fill', dark: true },
  { id: 'midnight', label: 'Midnight', icon: 'ph:moon-stars-fill', dark: true },
  { id: 'nord', label: 'Nord', icon: 'ph:snowflake-fill', dark: true }
];

export function useTheme() {
  const store = useThemeStore();

  return {
    themeId: computed(() => store.themeId),
    customColor: computed(() => store.customColor),
    themes: THEME_OPTIONS,
    setTheme: (id: ThemeId) => store.setTheme(id),
    setCustomColor: (hex: string) => store.setCustomColor(hex),
    resetCustomColor: () => store.resetCustomColor(),
    initialize: () => store.initialize()
  };
}
