import { SendHorizontal } from 'lucide-react'
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { Alert } from '../../../components/Alert'
import { CommonButton } from '../../../components/CommonButton'
import { cx } from '../../../lib/cx'
import { joinText } from '../../../lib/text'
import { RecordingTimer } from '../../voice/components/RecordingTimer'
import { VoiceButton } from '../../voice/components/VoiceButton'
import { useVoiceTranscription } from '../../voice/hooks/useVoiceTranscription'
import type { VoiceResult } from '../../voice/voice.types'
import { MESSAGE_CONTENT_MAX_LENGTH } from '../messages.constants'
import type { CreateMessageInput } from '../messages.types'

const MAX_TEXTAREA_HEIGHT_PX = 192

// Voice details kept with the draft until it is sent or cleared.
type VoiceDraft = Required<Pick<VoiceResult, 'transcript' | 'durationMs'>> & { languageCode?: string }

interface ComposerProps {
  // Rejects if sending failed; the draft is then restored.
  onSend: (input: CreateMessageInput) => Promise<void>
  disabled?: boolean
}

export function Composer({ onSend, disabled = false }: ComposerProps) {
  const [draft, setDraft] = useState('')
  const [voiceDraft, setVoiceDraft] = useState<VoiceDraft | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const voice = useVoiceTranscription({
    onComplete: (result) => {
      if (!result.transcript) return
      setDraft((prev) => joinText(prev, result.transcript))
      setVoiceDraft((prev) => ({
        transcript: joinText(prev?.transcript ?? '', result.transcript),
        durationMs: (prev?.durationMs ?? 0) + result.durationMs,
        languageCode: result.languageCode ?? prev?.languageCode,
      }))
      textareaRef.current?.focus()
    },
  })

  const isRecording = voice.isActive
  // While recording, the live transcript is shown after the draft, read-only and muted.
  const shownText = isRecording ? joinText(draft, voice.liveText) : draft
  const canSend = !disabled && !isRecording && draft.trim().length > 0

  // Grow the textarea with its content, up to a limit.
  useLayoutEffect(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`
  }, [shownText])

  function handleChange(value: string) {
    setDraft(value)
    if (!value.trim()) setVoiceDraft(null) // cleared: it's no longer a voice message
  }

  async function submit() {
    if (!canSend) return
    const sentDraft = draft
    const sentVoice = voiceDraft
    const input: CreateMessageInput = { content: draft.trim() }
    if (sentVoice) {
      input.voiceTranscript = sentVoice.transcript
      input.voiceDurationMs = Math.round(sentVoice.durationMs)
      if (sentVoice.languageCode) input.voiceLanguage = sentVoice.languageCode
    }

    setDraft('')
    setVoiceDraft(null)
    try {
      await onSend(input)
    } catch {
      // The parent shows the error; give the text back so nothing is lost.
      setDraft(sentDraft)
      setVoiceDraft(sentVoice)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      void submit()
    }
  }

  return (
    <div className="border-t border-line bg-surface p-3">
      {voice.error && (
        <Alert className="mb-2" onDismiss={voice.clearError}>
          {voice.error}
        </Alert>
      )}

      <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-surface px-3 py-2 focus-within:border-primary">
        <textarea
          ref={textareaRef}
          value={shownText}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          readOnly={isRecording}
          maxLength={MESSAGE_CONTENT_MAX_LENGTH}
          rows={1}
          aria-label="Message"
          placeholder={isRecording ? 'Listening…' : 'Type a message, or tap the mic and speak'}
          className={cx(
            'flex-1 resize-none bg-transparent py-1.5 text-sm outline-none placeholder:text-fg-muted',
            isRecording ? 'text-fg-muted' : 'text-fg',
          )}
        />
        {voice.status === 'recording' && voice.startedAt !== null && <RecordingTimer startedAt={voice.startedAt} />}
        <VoiceButton status={voice.status} onStart={voice.start} onStop={voice.stop} disabled={disabled} />
        <CommonButton
          variant="primary"
          size="iconLg"
          rounded="full"
          onClick={() => void submit()}
          disabled={!canSend}
          aria-label="Send message"
        >
          <SendHorizontal className="size-5" />
        </CommonButton>
      </div>

      <p className="mt-1.5 px-1 text-xs text-fg-muted">
        {isRecording
          ? 'Transcribing live. Stop the mic to edit the text.'
          : voiceDraft
            ? 'Voice transcript added. Edit it if needed, then send.'
            : 'Enter to send, Shift+Enter for a new line. Hindi, English or both.'}
      </p>
    </div>
  )
}
