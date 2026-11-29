import { LoaderCircle, Mic, Square } from 'lucide-react'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import type { VoiceStatus } from '../voice.types'

interface VoiceButtonProps {
  status: VoiceStatus
  onStart: () => void
  onStop: () => void
  disabled?: boolean
}

const labels: Record<VoiceStatus, string> = {
  idle: 'Start voice input',
  connecting: 'Connecting… (click to cancel)',
  recording: 'Stop recording',
  finishing: 'Finishing transcription…',
}

export function VoiceButton({ status, onStart, onStop, disabled = false }: VoiceButtonProps) {
  const Icon = status === 'idle' ? Mic : status === 'recording' ? Square : LoaderCircle

  return (
    <CommonButton
      variant={status === 'idle' ? 'secondary' : 'danger'}
      size="iconLg"
      rounded="full"
      onClick={status === 'idle' ? onStart : onStop}
      disabled={disabled || status === 'finishing'}
      aria-pressed={status !== 'idle'}
      aria-label={labels[status]}
      title={labels[status]}
      className={cx(status === 'recording' && 'animate-pulse')}
    >
      <Icon className={cx('size-5', status !== 'idle' && status !== 'recording' && 'animate-spin')} />
    </CommonButton>
  )
}
