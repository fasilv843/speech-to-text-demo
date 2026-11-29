import { Mic, Pencil } from 'lucide-react'
import { cx } from '../../../lib/cx'
import { formatDuration } from '../../../lib/text'
import { SpeakButton } from '../../speech/components/SpeakButton'
import type { SpeechTarget } from '../../speech/speechPlayer'
import type { Message } from '../messages.types'

interface MessageBubbleProps {
  message: Pick<Message, 'role' | 'content' | 'messageType' | 'voiceTranscript' | 'voiceDurationMs'>
  onEdit?: () => void // only passed for the editable (last) user message
  speech?: SpeechTarget // only for saved messages (not the optimistic one being sent)
}

function VoiceBadge({ message }: Pick<MessageBubbleProps, 'message'>) {
  if (message.messageType === 'text') return null
  const isEdited = message.messageType === 'voice_edited'
  const duration = message.voiceDurationMs ? ` · ${formatDuration(message.voiceDurationMs)}` : ''

  return (
    <span
      className="inline-flex items-center gap-1"
      title={isEdited && message.voiceTranscript ? `Original transcript: ${message.voiceTranscript}` : undefined}
    >
      <Mic className="size-3" />
      {isEdited ? `Voice · edited${duration}` : `Voice${duration}`}
    </span>
  )
}

export function MessageBubble({ message, onEdit, speech }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const hasMeta = speech || (isUser && (message.messageType !== 'text' || onEdit))

  return (
    <div className={cx('flex max-w-[85%] flex-col gap-1', isUser ? 'items-end self-end' : 'items-start self-start')}>
      <div
        className={cx(
          'whitespace-pre-wrap wrap-break-word rounded-2xl px-4 py-2 text-sm',
          isUser ? 'bg-primary text-on-primary' : 'bg-surface-muted text-fg',
        )}
      >
        {message.content}
      </div>

      {hasMeta && (
        <div className="flex items-center gap-3 px-1 text-xs text-fg-muted">
          {speech && <SpeakButton {...speech} />}
          <VoiceBadge message={message} />
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 rounded hover:text-fg"
              aria-label="Edit last message"
            >
              <Pencil className="size-3" />
              Edit
            </button>
          )}
        </div>
      )}
    </div>
  )
}
