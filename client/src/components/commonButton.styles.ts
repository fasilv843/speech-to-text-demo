import { cx } from '../lib/cx'

// Button look, shared by <CommonButton> and by links that should look like buttons.
// Kept out of CommonButton.tsx because component files should only export components.

export type ButtonVariant =
  | 'primary' // main action (send, save)
  | 'secondary' // neutral action (cancel)
  | 'danger' // destructive action (delete)
  | 'live' // the microphone while it is listening
  | 'ghost' // muted icon button that gets a background on hover
  | 'link' // inline text button inside muted text (edit, read aloud)
  | 'bare' // no colors of its own; inherits from the parent (alert dismiss)

export type ButtonSize =
  | 'xs' // compact text button
  | 'sm'
  | 'md'
  | 'iconXs'
  | 'iconSm'
  | 'iconMd'
  | 'iconLg'
  | 'inline' // no padding, sits inside a line of text

export type ButtonRounded = 'md' | 'lg' | 'full'

export interface ButtonStyleOptions {
  variant?: ButtonVariant
  size?: ButtonSize
  rounded?: ButtonRounded
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-hover',
  secondary: 'bg-secondary text-on-secondary hover:bg-secondary-hover',
  danger: 'bg-danger text-on-danger hover:bg-danger-hover',
  live: 'bg-live text-on-live hover:bg-live-hover',
  ghost: 'text-fg-muted hover:bg-secondary-hover hover:text-fg',
  link: 'hover:text-fg',
  bare: 'hover:opacity-70',
}

const sizeClasses: Record<ButtonSize, string> = {
  xs: 'gap-1 px-2 py-0.5 text-xs font-medium',
  sm: 'gap-1 px-3 py-1.5 text-xs font-medium',
  md: 'gap-2 px-3 py-2 text-sm font-medium',
  iconXs: 'p-0.5',
  iconSm: 'p-1',
  iconMd: 'p-1.5',
  iconLg: 'p-2',
  inline: 'gap-1',
}

const roundedClasses: Record<ButtonRounded, string> = {
  md: 'rounded',
  lg: 'rounded-lg',
  full: 'rounded-full',
}

export function commonButtonClass({ variant = 'primary', size = 'md', rounded = 'md' }: ButtonStyleOptions = {}): string {
  return cx(
    'inline-flex shrink-0 items-center justify-center transition disabled:cursor-not-allowed disabled:opacity-40',
    variantClasses[variant],
    sizeClasses[size],
    roundedClasses[rounded],
  )
}
