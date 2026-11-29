import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Alert } from '../../../components/Alert'
import { errorMessage, HttpError } from '../../../lib/http'
import { useChats } from '../../chats/chats.queries'
import { chatTitle } from '../../chats/chats.types'
import { useEditLastMessage, useMessages, useSendMessage } from '../messages.queries'
import type { CreateMessageInput, Message } from '../messages.types'
import { Composer } from './Composer'
import { EditMessageForm } from './EditMessageForm'
import { EmptyConversation } from './EmptyConversation'
import { MessageBubble } from './MessageBubble'
import { MessageList } from './MessageList'
import { ReplyPending } from './ReplyPending'

interface ConversationViewProps {
  chatId?: string // undefined = new chat (created on the first send)
  onOpenSidebar: () => void
}

// State that belongs to one chat is stored with its chatId, so switching chats hides it.
interface ChatScoped<T> {
  chatId: string
  value: T
}

// While an edit is saving: show the edited text and hide the old reply after it.
function applyPendingEdit(messages: Message[], messageId: string, content: string): Message[] {
  const index = messages.findIndex((m) => m.id === messageId)
  if (index === -1) return messages
  return [...messages.slice(0, index), { ...messages[index], content }]
}

export function ConversationView({ chatId, onOpenSidebar }: ConversationViewProps) {
  const navigate = useNavigate()
  const chats = useChats()
  const messagesQuery = useMessages(chatId)
  const send = useSendMessage()
  const edit = useEditLastMessage()
  const [editing, setEditing] = useState<ChatScoped<string> | null>(null)
  const [replyError, setReplyError] = useState<ChatScoped<string> | null>(null)

  const sendingHere = send.isPending && send.variables.chatId === chatId
  const editingHere = edit.isPending && edit.variables.chatId === chatId
  const isBusy = send.isPending || edit.isPending

  const savedMessages = chatId ? (messagesQuery.data ?? []) : []
  const messages = editingHere
    ? applyPendingEdit(savedMessages, edit.variables.messageId, edit.variables.content)
    : savedMessages
  const lastUserMessageId = savedMessages.findLast((m) => m.role === 'user')?.id
  const editingId = editing && editing.chatId === chatId ? editing.value : null
  const replyErrorHere = replyError && replyError.chatId === chatId ? replyError.value : null

  const isMissing =
    messagesQuery.error instanceof HttpError && [400, 404].includes(messagesQuery.error.status)
  const requestError =
    (send.isError && send.variables.chatId === chatId && errorMessage(send.error)) ||
    (edit.isError && edit.variables.chatId === chatId && errorMessage(edit.error)) ||
    null

  async function handleSend(input: CreateMessageInput) {
    setReplyError(null)
    const startedIn = chatId
    const { chatId: savedChatId, exchange } = await send.mutateAsync({ chatId: startedIn, input })
    if (exchange.replyError) setReplyError({ chatId: savedChatId, value: exchange.replyError })
    if (!startedIn) navigate(`/chats/${savedChatId}`)
  }

  async function handleSaveEdit(messageId: string, content: string) {
    if (!chatId) return
    setEditing(null)
    setReplyError(null)
    try {
      const exchange = await edit.mutateAsync({ chatId, messageId, content })
      if (exchange.replyError) setReplyError({ chatId, value: exchange.replyError })
    } catch {
      // Shown through edit.error.
    }
  }

  const title = chatId ? chatTitle(chats.data?.find((chat) => chat.id === chatId)) : 'New chat'
  const isEmpty = !chatId && !sendingHere

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-2 border-b border-line px-4 py-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          className="rounded-lg p-1.5 text-fg-muted hover:bg-surface-muted md:hidden"
          aria-label="Open chat list"
        >
          <Menu className="size-5" />
        </button>
        <h1 className="truncate text-base font-semibold">{title}</h1>
      </header>

      {isMissing ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-fg-muted">
          <p>This chat doesn't exist or was deleted.</p>
          <Link to="/" className="font-medium text-primary-fg hover:underline">
            Start a new chat
          </Link>
        </div>
      ) : isEmpty ? (
        <EmptyConversation />
      ) : (
        <MessageList scrollKey={`${messages.length}-${sendingHere}-${editingHere}-${editingId}`}>
          {messagesQuery.isPending && chatId && <p className="text-center text-sm text-fg-muted">Loading messages…</p>}
          {messagesQuery.isError && !isMissing && (
            <Alert>Could not load messages: {errorMessage(messagesQuery.error)}</Alert>
          )}

          {messages.map((message) =>
            message.id === editingId ? (
              <EditMessageForm
                key={message.id}
                initialContent={message.content}
                onSave={(content) => void handleSaveEdit(message.id, content)}
                onCancel={() => setEditing(null)}
              />
            ) : (
              <MessageBubble
                key={message.id}
                message={message}
                speech={chatId ? { chatId, messageId: message.id, version: message.updatedAt } : undefined}
                onEdit={
                  chatId && message.id === lastUserMessageId && !isBusy
                    ? () => setEditing({ chatId, value: message.id })
                    : undefined
                }
              />
            ),
          )}

          {/* Optimistic bubble for the message being sent. */}
          {sendingHere && (
            <MessageBubble
              message={{
                role: 'user',
                content: send.variables.input.content,
                messageType: send.variables.input.voiceTranscript ? 'voice' : 'text',
                voiceTranscript: null,
                voiceDurationMs: send.variables.input.voiceDurationMs ?? null,
              }}
            />
          )}
          {(sendingHere || editingHere) && <ReplyPending />}

          {replyErrorHere && <Alert tone="warning">{replyErrorHere}</Alert>}
          {requestError && <Alert>{requestError}</Alert>}
        </MessageList>
      )}

      <Composer onSend={handleSend} disabled={isBusy || isMissing} />
    </div>
  )
}
