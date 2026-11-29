// Mirrors the server's Message entity (server/src/messages/message.entity.ts).
export type MessageRole = 'user' | 'assistant'
export type MessageType = 'text' | 'voice' | 'voice_edited'

export interface Message {
  id: string
  chatId: string
  role: MessageRole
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

// Response of send / edit: the user message plus the assistant reply (or why it failed).
export interface MessageExchange {
  userMessage: Message
  assistantMessage: Message | null
  replyError?: string
}
