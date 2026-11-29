import { useSyncExternalStore } from 'react'
import { themeStore } from '../theme'

// The user's theme choice (system / light / dark) and a setter.
export function useTheme() {
  const preference = useSyncExternalStore(themeStore.subscribe, themeStore.getPreference)
  return { preference, setPreference: themeStore.setPreference }
}
