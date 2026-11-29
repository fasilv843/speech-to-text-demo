import { useState } from 'react'
import { useNavigate } from 'react-router'
import { errorMessage } from '../../../lib/errors'
import { HTTP_STATUS, HttpError } from '../../../lib/http'
import { useChats } from '../../chats/chats.queries'
import { UNTITLED_CHAT_NAME } from '../../chats/chats.constants'
import { chatTitle } from '../../chats/chats.utils'
import { useEditLastMessage, useMessages, useSendMessage } from '../messages.queries'
import type { CreateMessageInput, Message } from '../messages.types'

// State that belongs to one chat is stored with its chatId, so switching chats hides it.
interface ChatScoped<T> {
  chatId: string
  value: T
}

// An invalid id (400) or a deleted chat (404) both mean "this chat doesn't exist".
const CHAT_NOT_FOUND_STATUSES: number[] = [HTTP_STATUS.BAD_REQUEST, HTTP_STATUS.NOT_FOUND]

// While an edit is saving: show the edited text and hide the old reply after it.
function applyPendingEdit(messages: Message[], messageId: string, content: string): Message[] {
  const index = messages.findIndex((m) => m.id === messageId)
  if (index === -1) return messages
  return [...messages.slice(0, index), { ...messages[index], content }]
}

// Everything the conversation screen needs, apart from the markup: the chat's messages
// (with in-flight sends and edits applied), the busy and error states, and the actions.
// chatId undefined = a new chat, created on the first send.
export function useConversation(chatId: string | undefined) {
  const navigate = useNavigate()
  const chats = useChats()
  const messagesQuery = useMessages(chatId)
  const sendMutation = useSendMessage()
  const editMutation = useEditLastMessage()
  const [editing, setEditing] = useState<ChatScoped<string> | null>(null)
  const [replyError, setReplyError] = useState<ChatScoped<string> | null>(null)

  // Mutations are app-wide; only show their progress and errors in the chat they belong to.
  const sendingHere = sendMutation.isPending && sendMutation.variables.chatId === chatId
  const editingHere = editMutation.isPending && editMutation.variables.chatId === chatId
  const isBusy = sendMutation.isPending || editMutation.isPending

  const savedMessages = chatId ? (messagesQuery.data ?? []) : []
  const messages = editingHere
    ? applyPendingEdit(savedMessages, editMutation.variables.messageId, editMutation.variables.content)
    : savedMessages
  const lastUserMessageId = savedMessages.findLast((m) => m.role === 'user')?.id
  const editingId = editing && editing.chatId === chatId ? editing.value : null
  const replyErrorHere = replyError && replyError.chatId === chatId ? replyError.value : null

  const isChatNotFound =
    messagesQuery.error instanceof HttpError && CHAT_NOT_FOUND_STATUSES.includes(messagesQuery.error.status)
  const loadError = messagesQuery.isError && !isChatNotFound ? errorMessage(messagesQuery.error) : null
  const requestError =
    (sendMutation.isError && sendMutation.variables.chatId === chatId && errorMessage(sendMutation.error)) ||
    (editMutation.isError && editMutation.variables.chatId === chatId && errorMessage(editMutation.error)) ||
    null

  const title = chatId ? chatTitle(chats.data?.find((chat) => chat.id === chatId)) : UNTITLED_CHAT_NAME
  const isEmpty = !chatId && !sendingHere

  // Rejects if sending failed, so the composer can restore the draft.
  async function handleSend(input: CreateMessageInput) {
    setReplyError(null)
    const startedIn = chatId
    const { chatId: savedChatId, exchange } = await sendMutation.mutateAsync({ chatId: startedIn, input })
    if (exchange.replyError) setReplyError({ chatId: savedChatId, value: exchange.replyError })
    if (!startedIn) navigate(`/chats/${savedChatId}`)
  }

  async function handleSaveEdit(messageId: string, content: string) {
    if (!chatId) return
    setEditing(null)
    setReplyError(null)
    try {
      const exchange = await editMutation.mutateAsync({ chatId, messageId, content })
      if (exchange.replyError) setReplyError({ chatId, value: exchange.replyError })
    } catch {
      // Shown through requestError.
    }
  }

  function startEditing(messageId: string) {
    if (chatId) setEditing({ chatId, value: messageId })
  }

  return {
    title,
    messages,
    isLoading: Boolean(chatId) && messagesQuery.isPending,
    isEmpty,
    isChatNotFound,
    isBusy,
    sendingHere,
    sendingInput: sendingHere ? sendMutation.variables.input : null,
    editingHere,
    editingId,
    lastUserMessageId,
    loadError,
    requestError,
    replyError: replyErrorHere,
    handleSend,
    handleSaveEdit,
    startEditing,
    cancelEditing: () => setEditing(null),
  }
}
