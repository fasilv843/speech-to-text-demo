import { LoaderCircle, Play, Square, Volume2, type LucideIcon } from 'lucide-react'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import { useSpeechPlayer } from '../hooks/useSpeechPlayer'
import { audioKey } from '../speechPlayer'
import type { AudioKind, AudioTarget } from '../speech.types'

const LABELS: Record<AudioKind, { icon: LucideIcon; play: string; stop: string }> = {
  speech: { icon: Volume2, play: 'Read aloud', stop: 'Stop reading' },
  recording: { icon: Play, play: 'Play recording', stop: 'Stop playback' },
}

// Plays a message's audio: read aloud (Gemini TTS) or the user's own recording.
// Click again to stop.
export function AudioButton(target: AudioTarget) {
  const player = useSpeechPlayer()
  const key = audioKey(target)
  const status = player.key === key ? player.status : 'idle'
  const error = player.error?.key === key ? player.error.message : null
  const labels = LABELS[target.kind]

  const Icon = status === 'loading' ? LoaderCircle : status === 'playing' ? Square : labels.icon
  const label = status === 'idle' ? labels.play : labels.stop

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
