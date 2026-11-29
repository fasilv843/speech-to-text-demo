// Must match the inline script in client/index.html, which applies the theme before the first paint.
export const THEME_STORAGE_KEY = 'theme-preference'

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type ResolvedTheme = 'light' | 'dark'

export const DARK_MODE_QUERY = '(prefers-color-scheme: dark)'
