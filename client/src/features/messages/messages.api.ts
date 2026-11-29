import { getJson, patchJson, postJson } from '../../lib/http'
import type { CreateMessageInput, Message, MessageExchange } from './messages.types'

// Oldest first.
export function listMessages(chatId: string): Promise<Message[]> {
  return getJson<Message[]>(`/api/chats/${chatId}/messages`)
}

export function sendMessage(chatId: string, input: CreateMessageInput): Promise<MessageExchange> {
  return postJson<MessageExchange>(`/api/chats/${chatId}/messages`, input)
}

// Only the chat's last user message can be edited; the reply is regenerated.
export function editLastMessage(chatId: string, messageId: string, content: string): Promise<MessageExchange> {
  return patchJson<MessageExchange>(`/api/chats/${chatId}/messages/${messageId}`, { content })
}
