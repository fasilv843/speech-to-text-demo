// Mirrors the server's Message entity (server/src/messages/message.entity.ts).
export type MessageType = 'text' | 'voice' | 'voice_edited'

export interface Message {
  id: string
  content: string
  messageType: MessageType
  voiceTranscript: string | null
  voiceDurationMs: number | null
  voiceLanguage: string | null
  createdAt: string
  updatedAt: string
}

export interface CreateMessageInput {
  content: string
  voiceTranscript?: string
  voiceDurationMs?: number
  voiceLanguage?: string
}

export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}
