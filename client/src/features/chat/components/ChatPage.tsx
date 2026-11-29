import { useChat } from '../hooks/useChat'
import { useVoiceToggle } from '../hooks/useVoiceToggle'
import { ChatInput } from './ChatInput'
import { MessageList } from './MessageList'
import { VoiceButton } from './VoiceButton'

export function ChatPage() {
  const { messages, isSending, error, send } = useChat()
  const { isListening, toggle } = useVoiceToggle()

  return (
    <div className="mx-auto flex h-dvh max-w-3xl flex-col bg-surface">
      <header className="border-b border-line px-4 py-3">
        <h1 className="text-lg font-semibold">Speech to Text</h1>
      </header>

      <MessageList messages={messages} />

      {error && (
        <p
          role="alert"
          className="mx-4 mb-2 rounded-lg border border-danger-line bg-danger-soft px-3 py-2 text-sm text-danger-fg"
        >
          {error}
        </p>
      )}

      <footer className="flex items-center gap-2 border-t border-line p-3">
        <VoiceButton isListening={isListening} onToggle={toggle} />
        <ChatInput onSend={send} disabled={isSending} />
      </footer>
    </div>
  )
}
