import { useEffect, useState } from 'react'
import { formatDuration } from '../../../lib/text'

// Shows m:ss since startedAt. Ticks on its own so the rest of the composer doesn't re-render.
export function RecordingTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  return (
    <span className="shrink-0 self-center text-xs tabular-nums text-danger-fg" aria-live="off">
      {formatDuration(Math.max(0, now - startedAt))}
    </span>
  )
}
