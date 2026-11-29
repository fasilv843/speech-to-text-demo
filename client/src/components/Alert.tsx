import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from '../lib/cx'
import { CommonButton } from './CommonButton'

type AlertTone = 'danger' | 'warning' | 'info'

const toneClasses: Record<AlertTone, string> = {
  danger: 'border-danger-line bg-danger-soft text-danger-fg',
  warning: 'border-warning-line bg-warning-soft text-warning-fg',
  info: 'border-info-line bg-info-soft text-info-fg',
}

interface AlertProps {
  tone?: AlertTone
  children: ReactNode
  onDismiss?: () => void
  className?: string
}

export function Alert({ tone = 'danger', children, onDismiss, className }: AlertProps) {
  return (
    <div
      role="alert"
      className={cx('flex items-start gap-2 rounded-lg border px-3 py-2 text-sm', toneClasses[tone], className)}
    >
      <div className="flex-1">{children}</div>
      {onDismiss && (
        <CommonButton variant="bare" size="iconXs" onClick={onDismiss} aria-label="Dismiss">
          <X className="size-4" />
        </CommonButton>
      )}
    </div>
  )
}
