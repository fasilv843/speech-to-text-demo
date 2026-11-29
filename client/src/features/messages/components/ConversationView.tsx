import { Alert } from '../../../components/Alert'
import { StatusMessage } from '../../../components/StatusMessage'
import { useConversation } from '../hooks/useConversation'
import { ChatNotFound } from './ChatNotFound'
import { Composer } from './Composer'
import { ConversationHeader } from './ConversationHeader'
import { EditMessageForm } from './EditMessageForm'
import { EmptyConversation } from './EmptyConversation'
import { MessageBubble } from './MessageBubble'
import { MessageList } from './MessageList'
import { ReplyPending } from './ReplyPending'

interface ConversationViewProps {
  chatId?: string // undefined = new chat (created on the first send)
  onOpenSidebar: () => void
}

// The chat screen: header, messages (or an empty / not-found state) and the composer.
// All state and actions come from useConversation; this file is only layout.
export function ConversationView({ chatId, onOpenSidebar }: ConversationViewProps) {
  const conversation = useConversation(chatId)
  const { messages, editingId, sendingInput } = conversation

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ConversationHeader title={conversation.title} onOpenSidebar={onOpenSidebar} />

      {conversation.isChatNotFound ? (
        <ChatNotFound />
      ) : conversation.isEmpty ? (
        <EmptyConversation />
      ) : (
        <MessageList
          scrollKey={`${messages.length}-${conversation.sendingHere}-${conversation.editingHere}-${editingId}`}
        >
          {conversation.isLoading && <StatusMessage className="text-center">Loading messages…</StatusMessage>}
          {conversation.loadError && <Alert>Could not load messages: {conversation.loadError}</Alert>}

          {messages.map((message) =>
            message.id === editingId ? (
              <EditMessageForm
                key={message.id}
                initialContent={message.content}
                onSave={(content) => void conversation.handleSaveEdit(message.id, content)}
                onCancel={conversation.cancelEditing}
              />
            ) : (
              <MessageBubble
                key={message.id}
                message={message}
                speech={chatId ? { chatId, messageId: message.id, version: message.updatedAt } : undefined}
                onEdit={
                  message.id === conversation.lastUserMessageId && !conversation.isBusy
                    ? () => conversation.startEditing(message.id)
                    : undefined
                }
              />
            ),
          )}

          {/* Optimistic bubble for the message being sent. */}
          {sendingInput && (
            <MessageBubble
              message={{
                role: 'user',
                content: sendingInput.content,
                messageType: sendingInput.voiceTranscript ? 'voice' : 'text',
                voiceTranscript: null,
                voiceDurationMs: sendingInput.voiceDurationMs ?? null,
              }}
            />
          )}
          {(conversation.sendingHere || conversation.editingHere) && <ReplyPending />}

          {conversation.replyError && <Alert tone="warning">{conversation.replyError}</Alert>}
          {conversation.requestError && <Alert>{conversation.requestError}</Alert>}
        </MessageList>
      )}

      <Composer onSend={conversation.handleSend} disabled={conversation.isBusy || conversation.isChatNotFound} />
    </div>
  )
}
