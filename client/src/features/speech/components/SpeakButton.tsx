import { LoaderCircle, Square, Volume2 } from 'lucide-react'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import { useSpeechPlayer } from '../hooks/useSpeechPlayer'
import type { SpeechTarget } from '../speech.types'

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
      <CommonButton
        variant="link"
        size="inline"
        onClick={() => player.toggle(target)}
        aria-label={label}
        aria-pressed={status !== 'idle'}
        title={label}
        className={cx(status !== 'idle' && 'text-primary-fg')}
      >
        <Icon className={cx('size-3.5', status === 'loading' && 'animate-spin')} />
        {status === 'loading' && <span>Loading…</span>}
      </CommonButton>
      {error && (
        <span role="alert" className="text-danger-fg">
          {error}
        </span>
      )}
    </span>
  )
}
