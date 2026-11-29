export type SpeechStatus = 'idle' | 'loading' | 'playing'

// State of the app-wide speech player (see speechPlayer.ts).
export interface SpeechState {
  messageId: string | null
  status: SpeechStatus
  error: { messageId: string; message: string } | null
}

// The message to read aloud.
export interface SpeechTarget {
  chatId: string
  messageId: string
  version: string // changes when the message is edited (its updatedAt)
}
