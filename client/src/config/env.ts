// Empty string means "same origin": in dev the Vite proxy forwards /api and /ws to the server.
export const API_BASE_URL: string = import.meta.env.VITE_API_URL ?? ''

// WebSocket endpoint for live transcription (http -> ws, https -> wss).
export const TRANSCRIBE_WS_URL = `${(API_BASE_URL || window.location.origin).replace(/^http/, 'ws')}/ws/transcribe`
