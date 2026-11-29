import type { ButtonHTMLAttributes } from 'react'
import { cx } from '../lib/cx'
import { commonButtonClass, type ButtonStyleOptions } from './commonButton.styles'

type CommonButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleOptions

// The app's button. Defaults to type="button" so it never submits a form by accident;
// pass type="submit" explicitly for form buttons.
export function CommonButton({ variant, size, rounded, className, type = 'button', ...props }: CommonButtonProps) {
  return <button type={type} className={cx(commonButtonClass({ variant, size, rounded }), className)} {...props} />
}
