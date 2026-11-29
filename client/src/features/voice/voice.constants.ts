// Audio sent to the server: 16 kHz mono PCM16 (what Gemini Live expects), in ~100 ms chunks.
export const TARGET_SAMPLE_RATE = 16000
export const CHUNK_MS = 100

// Must match registerProcessor(...) in audio/pcm-recorder.worklet.js.
export const PCM_RECORDER_PROCESSOR = 'pcm-recorder'

// Gemini Live sessions are limited to 10 minutes; stop well before that.
export const MAX_RECORDING_MS = 5 * 60 * 1000
