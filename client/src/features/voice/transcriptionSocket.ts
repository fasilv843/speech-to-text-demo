// Typed wrapper over the /ws/transcribe WebSocket (protocol: server/src/transcription/transcription.events.ts).

export interface TranscriptionSocketHandlers {
  onReady(): void
  onInterim(text: string): void
  onFinal(text: string, languageCode?: string): void
  // recordingId: the saved audio, to send with the message (missing if it wasn't saved).
  onDone(recordingId?: string): void
  onError(message: string): void
}

type ServerFrame =
  | { event: 'ready' }
  | { event: 'interim'; data: { text: string } }
  | { event: 'final'; data: { text: string; languageCode?: string } }
  | { event: 'done'; data?: { recordingId?: string } }
  | { event: 'error'; data: { message: string } }

export class TranscriptionSocket {
  private readonly ws: WebSocket
  private readonly handlers: TranscriptionSocketHandlers
  private closedByClient = false

  constructor(url: string, handlers: TranscriptionSocketHandlers) {
    this.handlers = handlers
    this.ws = new WebSocket(url)
    this.ws.onopen = () => this.send('start')
    this.ws.onmessage = (event: MessageEvent<string>) => this.dispatch(event.data)
    // onerror is always followed by onclose, which reports the problem once.
    this.ws.onclose = () => {
      if (!this.closedByClient) {
        this.handlers.onError('Lost connection to the transcription server')
      }
    }
  }

  sendAudio(base64Pcm: string): void {
    this.send('audio', base64Pcm)
  }

  stop(): void {
    this.send('stop')
  }

  close(): void {
    this.closedByClient = true
    this.ws.close()
  }

  private send(event: 'start' | 'audio' | 'stop', data?: unknown): void {
    if (this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ event, data }))
    }
  }

  private dispatch(raw: string): void {
    let frame: ServerFrame
    try {
      frame = JSON.parse(raw) as ServerFrame
    } catch {
      return
    }

    switch (frame.event) {
      case 'ready':
        return this.handlers.onReady()
      case 'interim':
        return this.handlers.onInterim(frame.data.text)
      case 'final':
        return this.handlers.onFinal(frame.data.text, frame.data.languageCode)
      case 'done':
        return this.handlers.onDone(frame.data?.recordingId)
      case 'error':
        return this.handlers.onError(frame.data.message)
    }
  }
}
