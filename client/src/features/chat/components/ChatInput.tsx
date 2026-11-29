import { SendHorizontal } from 'lucide-react'
import { useState, type FormEvent } from 'react'

interface ChatInputProps {
  onSend: (text: string) => void
  disabled?: boolean
}

export function ChatInput({ onSend, disabled = false }: ChatInputProps) {
  const [text, setText] = useState('')
  const canSend = !disabled && text.trim().length > 0

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSend) return
    onSend(text)
    setText('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 items-center gap-2">
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Type a message..."
        aria-label="Message"
        className="flex-1 rounded-full border border-line-strong bg-surface px-4 py-2 text-sm text-fg outline-none placeholder:text-fg-muted focus:border-primary"
      />
      <button
        type="submit"
        disabled={!canSend}
        aria-label="Send message"
        className="rounded-full bg-primary p-2 text-on-primary transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-40"
      >
        <SendHorizontal className="size-5" />
      </button>
    </form>
  )
}
