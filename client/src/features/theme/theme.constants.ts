// Must match the inline script in client/index.html, which applies the theme before the first paint.
export const THEME_STORAGE_KEY = 'theme-preference'

export const THEME_PREFERENCES = ['system', 'light', 'dark'] as const
export type ThemePreference = (typeof THEME_PREFERENCES)[number]
export type ResolvedTheme = 'light' | 'dark'

export const DARK_MODE_QUERY = '(prefers-color-scheme: dark)'

// Must match --color-page in index.css and the inline script in client/index.html.
export const THEME_COLOR_BY_MODE: Record<ResolvedTheme, string> = {
  light: '#f3f4f8',
  dark: '#12132a',
}
