import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react'
import { cx } from '../../../lib/cx'
import { useTheme } from '../hooks/useTheme'
import type { ThemePreference } from '../theme.constants'

const OPTIONS: Array<{ value: ThemePreference; label: string; Icon: LucideIcon }> = [
  { value: 'system', label: 'Match system', Icon: Monitor },
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
]

// Three-way switch for the color theme: follow the system, or force light or dark.
export function ThemeSwitch() {
  const { preference, setPreference } = useTheme()

  return (
    <div role="radiogroup" aria-label="Color theme" className="flex rounded-full bg-surface-muted p-1">
      {OPTIONS.map(({ value, label, Icon }) => {
        const isSelected = preference === value
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={label}
            title={label}
            onClick={() => setPreference(value)}
            className={cx(
              'flex flex-1 items-center justify-center rounded-full py-1.5 transition',
              isSelected ? 'bg-surface text-fg shadow-sm' : 'text-fg-muted hover:text-fg',
            )}
          >
            <Icon className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
