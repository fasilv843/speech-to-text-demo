import { deleteRequest, getJson, patchJson, postJson } from '../../lib/http'
import type { Chat } from './chats.types'

// Most recently active first.
export function listChats(): Promise<Chat[]> {
  return getJson<Chat[]>('/api/chats')
}

export function createChat(name?: string): Promise<Chat> {
  return postJson<Chat>('/api/chats', name ? { name } : {})
}

export function renameChat(chatId: string, name: string): Promise<Chat> {
  return patchJson<Chat>(`/api/chats/${chatId}`, { name })
}

export function deleteChat(chatId: string): Promise<void> {
  return deleteRequest(`/api/chats/${chatId}`)
}
