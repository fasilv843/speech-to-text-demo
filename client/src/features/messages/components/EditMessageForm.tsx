import { useState, type FormEvent, type KeyboardEvent } from 'react'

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
      if (canSave) onSave(content.trim())
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-[85%] flex-col gap-2 self-end">
      <textarea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        onKeyDown={handleKeyDown}
        rows={3}
        autoFocus
        aria-label="Edit message"
        className="w-full resize-y rounded-2xl border border-primary bg-surface px-4 py-2 text-sm text-fg outline-none"
      />
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full bg-secondary px-3 py-1.5 text-xs font-medium text-on-secondary hover:bg-secondary-hover"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-on-primary hover:bg-primary-hover disabled:opacity-40"
        >
          Save & regenerate
        </button>
      </div>
    </form>
  )
}
