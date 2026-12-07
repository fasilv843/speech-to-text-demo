import {
  DARK_MODE_QUERY,
  THEME_COLOR_BY_MODE,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from './theme.constants'

// App-wide theme store. The user picks System, Light or Dark; <html data-theme> always holds
// the resolved mode, which index.css uses to swap the color tokens.

const systemDark = window.matchMedia(DARK_MODE_QUERY)
const listeners = new Set<() => void>()
let preference: ThemePreference = readPreference()

function readPreference(): ThemePreference {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    return THEME_PREFERENCES.find((option) => option === saved) ?? 'system'
  } catch {
    return 'system' // storage blocked: follow the system setting
  }
}

function resolve(choice: ThemePreference): ResolvedTheme {
  if (choice === 'system') return systemDark.matches ? 'dark' : 'light'
  return choice
}

function apply() {
  const resolved = resolve(preference)
  document.documentElement.dataset.theme = resolved
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR_BY_MODE[resolved])
}

// "System" follows the operating system live, e.g. when it switches to dark at sunset.
systemDark.addEventListener('change', () => {
  if (preference === 'system') apply()
})

export const themeStore = {
  getPreference: (): ThemePreference => preference,

  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  setPreference(next: ThemePreference) {
    preference = next
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next)
    } catch {
      // Not saved; the choice still applies until the page is reloaded.
    }
    apply()
    listeners.forEach((listener) => listener())
  },
}
