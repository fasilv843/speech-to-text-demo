// WebSocket protocol for /ws/transcribe. Every frame is JSON: { event, data }.

// Client -> server
export const ClientEvent = {
  Start: 'start', // data: StartPayload (optional)
  Audio: 'audio', // data: base64 PCM16, 16 kHz, mono (~100 ms per chunk)
  Stop: 'stop', // no data
} as const;

// Server -> client
export const ServerEvent = {
  Ready: 'ready', // the mic can start streaming
  Interim: 'interim', // data: { text } – partial guess for the words being spoken
  Final: 'final', // data: { text, languageCode? } – finalized segment, append it
  Done: 'done', // data: DonePayload | undefined – all audio has been transcribed
  Error: 'error', // data: { message }
} as const;

export interface StartPayload {
  // BCP-47 hints such as ["hi-IN", "en-IN"]. Empty or missing = automatic detection.
  languageCodes?: string[];
}

export interface DonePayload {
  // The saved audio. Send it with the message (voiceRecordingIds) to keep it; unsent
  // recordings are deleted after an hour. Missing if nothing was recorded or saving failed.
  recordingId?: string;
}
