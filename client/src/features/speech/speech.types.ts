export type SpeechStatus = 'idle' | 'loading' | 'playing'

// speech: the message read aloud (Gemini TTS). recording: the user's own voice recording.
export type AudioKind = 'speech' | 'recording'

// State of the app-wide audio player (see speechPlayer.ts). key: see audioKey().
export interface SpeechState {
  key: string | null
  status: SpeechStatus
  error: { key: string; message: string } | null
}

// The message whose audio can be played.
export interface SpeechTarget {
  chatId: string
  messageId: string
  version: string // changes when the message is edited (its updatedAt)
}

export interface AudioTarget extends SpeechTarget {
  kind: AudioKind
}
