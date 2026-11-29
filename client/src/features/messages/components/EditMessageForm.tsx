import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { CommonButton } from '../../../components/CommonButton'
import { MESSAGE_CONTENT_MAX_LENGTH } from '../messages.constants'

interface EditMessageFormProps {
  initialContent: string
  onSave: (content: string) => void
  onCancel: () => void
}

// Inline editor for the last user message. Saving regenerates the reply.
export function EditMessageForm({ initialContent, onSave, onCancel }: EditMessageFormProps) {
  const [content, setContent] = useState(initialContent)
  const canSave = content.trim().length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (canSave) onSave(content.trim())
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape') onCancel()
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit() // same path as the Save button
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-[85%] flex-col gap-2 self-end">
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={handleKeyDown}
        maxLength={MESSAGE_CONTENT_MAX_LENGTH}
        rows={3}
        autoFocus
        aria-label="Edit message"
        className="w-full resize-y rounded-2xl border border-primary bg-surface px-4 py-2 text-sm text-fg outline-none"
      />
      <div className="flex justify-end gap-2">
        <CommonButton variant="secondary" size="sm" rounded="full" onClick={onCancel}>
          Cancel
        </CommonButton>
        <CommonButton type="submit" variant="primary" size="sm" rounded="full" disabled={!canSave}>
          Save & regenerate
        </CommonButton>
      </div>
    </form>
  )
}
