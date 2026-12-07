export type VoiceStatus = 'idle' | 'connecting' | 'recording' | 'finishing'

// What one recording produced, handed to the composer when it finishes.
export interface VoiceResult {
  transcript: string
  durationMs: number
  languageCode?: string
  recordingId?: string // the audio saved by the server, kept if sent with the message
}
