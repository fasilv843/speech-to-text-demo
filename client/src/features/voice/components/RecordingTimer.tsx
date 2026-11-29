import { useEffect, useState } from 'react'
import { formatDuration } from '../../../lib/format'

// How often the clock updates; well under a second so it never visibly skips.
const TICK_MS = 250

// Shows m:ss since startedAt. Ticks on its own so the rest of the composer doesn't re-render.
export function RecordingTimer({ startedAt }: { startedAt: number }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(id)
  }, [])

  return (
    <span className="shrink-0 self-center text-xs font-medium tabular-nums text-live-fg" aria-live="off">
      {formatDuration(Math.max(0, now - startedAt))}
    </span>
  )
}
