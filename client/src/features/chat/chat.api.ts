import { getJson, postJson } from '../../lib/http'
import type { CreateMessageInput, Message, Paginated } from './chat.types'

// Newest first, as returned by the server.
export function listMessages(limit = 50): Promise<Paginated<Message>> {
  return getJson<Paginated<Message>>(`/api/messages?limit=${limit}`)
}

export function createMessage(input: CreateMessageInput): Promise<Message> {
  return postJson<Message>('/api/messages', input)
}
