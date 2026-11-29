import type { ReactNode } from 'react'
import { cx } from '../lib/cx'

interface StatusMessageProps {
  children: ReactNode
  className?: string
}

// Muted one-line status text, e.g. "Loading chats…" or "No chats yet."
export function StatusMessage({ children, className }: StatusMessageProps) {
  return (
    <p role="status" className={cx('px-3 py-2 text-sm text-fg-muted', className)}>
      {children}
    </p>
  )
}
