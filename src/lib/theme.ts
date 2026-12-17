export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'cq-theme';
export const DEFAULT_THEME: ThemeMode = 'light';

export function resolveStoredTheme(raw: string | null | undefined): ThemeMode {
  return raw === 'dark' ? 'dark' : 'light';
}

export function toggleThemeMode(current: ThemeMode): ThemeMode {
  return current === 'dark' ? 'light' : 'dark';
}
