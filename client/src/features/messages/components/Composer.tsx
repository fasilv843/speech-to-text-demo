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

// Voice details kept with the draft until it is sent or cleared. A draft can be built from
// several recordings; their saved audio is linked to the message when it is sent.
type VoiceDraft = Required<Pick<VoiceResult, 'transcript' | 'durationMs'>> & {
  languageCode?: string
  recordingIds: string[]
}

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
        recordingIds: [...(prev?.recordingIds ?? []), ...(result.recordingId ? [result.recordingId] : [])],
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
      if (sentVoice.recordingIds.length > 0) input.voiceRecordingIds = sentVoice.recordingIds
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
    // The bottom padding grows on phones with a home indicator (safe-area inset).
    <div className="mx-auto w-full max-w-3xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {voice.error && (
        <Alert className="mb-2" onDismiss={voice.clearError}>
          {voice.error}
        </Alert>
      )}

      <div
        className={cx(
          'flex items-end gap-2 rounded-3xl border bg-surface py-2 pr-2 pl-5 transition',
          isRecording ? 'border-live-line ring-4 ring-live-soft' : 'border-line-strong focus-within:border-primary',
        )}
      >
        <textarea
          ref={textareaRef}
          value={shownText}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={handleKeyDown}
          readOnly={isRecording}
          maxLength={MESSAGE_CONTENT_MAX_LENGTH}
          rows={1}
          aria-label="Message"
          placeholder={isRecording ? 'Listening…' : 'Type, or tap the mic to speak'}
          className={cx(
            'flex-1 resize-none self-center bg-transparent py-1.5 leading-relaxed outline-none placeholder:text-fg-muted',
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

      <p className={cx('mt-2 px-5 text-xs', isRecording ? 'text-live-fg' : 'text-fg-muted')}>
        {isRecording
          ? 'Transcribing live. Stop the mic to edit the text.'
          : voiceDraft
            ? 'Voice transcript added. Edit it if needed, then send.'
            : (
              <>
                {/* Keyboard shortcuts mean nothing on a phone keyboard. */}
                <span className="pointer-coarse:hidden">Enter to send, Shift+Enter for a new line. </span>
                Speak in any language.
              </>
            )}
      </p>
    </div>
  )
}
