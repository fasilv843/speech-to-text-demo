import { Mic, MicOff } from 'lucide-react'

interface VoiceButtonProps {
  isListening: boolean
  onToggle: () => void
}

export function VoiceButton({ isListening, onToggle }: VoiceButtonProps) {
  const Icon = isListening ? MicOff : Mic

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isListening}
      aria-label={isListening ? 'Stop listening' : 'Start listening'}
      className={`rounded-full p-2 transition ${
        isListening
          ? 'animate-pulse bg-danger text-on-danger hover:bg-danger-hover'
          : 'bg-secondary text-on-secondary hover:bg-secondary-hover'
      }`}
    >
      <Icon className="size-5" />
    </button>
  )
}
