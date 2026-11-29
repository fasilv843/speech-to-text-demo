import { LoaderCircle, Square, Volume2 } from 'lucide-react'
import { cx } from '../../../lib/cx'
import type { SpeechTarget } from '../speechPlayer'
import { useSpeechPlayer } from '../useSpeechPlayer'

// Reads a message aloud (Gemini TTS). Click again to stop.
export function SpeakButton(target: SpeechTarget) {
  const player = useSpeechPlayer()
  const isThis = player.messageId === target.messageId
  const status = isThis ? player.status : 'idle'
  const error = player.error?.messageId === target.messageId ? player.error.message : null

  const Icon = status === 'loading' ? LoaderCircle : status === 'playing' ? Square : Volume2
  const label = status === 'idle' ? 'Read aloud' : 'Stop reading'

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => player.toggle(target)}
        aria-label={label}
        aria-pressed={status !== 'idle'}
        title={label}
        className={cx('inline-flex items-center gap-1 rounded hover:text-fg', status !== 'idle' && 'text-primary-fg')}
      >
        <Icon className={cx('size-3.5', status === 'loading' && 'animate-spin')} />
        {status === 'loading' && <span>Loading…</span>}
      </button>
      {error && (
        <span role="alert" className="text-danger-fg">
          {error}
        </span>
      )}
    </span>
  )
}
