import { Mic, Pencil } from 'lucide-react'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import { formatDuration } from '../../../lib/format'
import { AudioButton } from '../../speech/components/AudioButton'
import type { SpeechTarget } from '../../speech/speech.types'
import type { Message } from '../messages.types'

interface MessageBubbleProps {
  message: Pick<Message, 'role' | 'content' | 'messageType' | 'voiceTranscript' | 'voiceDurationMs'> &
    Partial<Pick<Message, 'hasRecording'>>
  onEdit?: () => void // only passed for the editable (last) user message
  speech?: SpeechTarget // only for saved messages (not the optimistic one being sent)
}

// "Spoken 0:12" for voice messages, "Spoken 0:12, edited" if the transcript was changed.
function VoiceBadge({ message }: Pick<MessageBubbleProps, 'message'>) {
  if (message.messageType === 'text') return null
  const isEdited = message.messageType === 'voice_edited'
  const duration = message.voiceDurationMs ? ` ${formatDuration(message.voiceDurationMs)}` : ''

  return (
    <span
      className="inline-flex items-center gap-1"
      title={isEdited && message.voiceTranscript ? `Original transcript: ${message.voiceTranscript}` : undefined}
    >
      <Mic className="size-3" />
      {`Spoken${duration}${isEdited ? ', edited' : ''}`}
    </span>
  )
}

// One turn of the conversation. The user's words sit in an indigo bubble on the right;
// the assistant's reply is plain text on the left, so the conversation reads like a page.
export function MessageBubble({ message, onEdit, speech }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  const hasMeta = speech || (isUser && (message.messageType !== 'text' || onEdit))

  return (
    <div className={cx('flex flex-col gap-1.5', isUser ? 'max-w-[85%] items-end self-end' : 'items-start self-stretch')}>
      <div
        className={cx(
          'whitespace-pre-wrap wrap-break-word leading-relaxed',
          isUser ? 'rounded-3xl rounded-br-md bg-primary px-4 py-2.5 text-on-primary' : 'max-w-prose text-fg',
        )}
      >
        {message.content}
      </div>

      {hasMeta && (
        <div className={cx('flex items-center gap-3 text-xs text-fg-muted', isUser && 'px-2')}>
          {speech && <AudioButton {...speech} kind="speech" />}
          {speech && message.hasRecording && <AudioButton {...speech} kind="recording" />}
          <VoiceBadge message={message} />
          {onEdit && (
            <CommonButton variant="link" size="inline" onClick={onEdit} aria-label="Edit last message">
              <Pencil className="size-3" />
              Edit
            </CommonButton>
          )}
        </div>
      )}
    </div>
  )
}
