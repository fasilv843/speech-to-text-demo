import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import type { IncomingMessage } from 'node:http';
import { WebSocket } from 'ws';
import type { TranscriptionStream } from './live-transcription-stream.js';
import { RecordingBuffer } from './recording-buffer.js';
import {
  ClientEvent,
  type DonePayload,
  ServerEvent,
  type StartPayload,
} from './transcription.events.js';
import { TranscriptionService } from './transcription.service.js';
import { VoiceRecordingsService } from './voice-recordings.service.js';

const MAX_AUDIO_CHUNK_CHARS = 64 * 1024; // ~100 ms of 16 kHz PCM16 is ~4.3 KB of base64
const LANGUAGE_CODE_PATTERN = /^[a-z]{2,3}(-[A-Z]{2})?$/;
const MAX_LANGUAGE_CODES = 5;

// Streams browser microphone audio to Gemini Live and sends transcripts back. The audio is
// also kept and saved when the recording stops, so the message can be played back later.
// One transcription stream per socket; the socket can record again after "done".
@WebSocketGateway({ path: '/ws/transcribe' })
export class TranscriptionGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(TranscriptionGateway.name);
  private readonly streams = new Map<WebSocket, TranscriptionStream>();
  private readonly recordings = new Map<WebSocket, RecordingBuffer>();
  private readonly starting = new Set<WebSocket>();
  private readonly allowedOrigin: string;

  constructor(
    private readonly transcription: TranscriptionService,
    private readonly voiceRecordings: VoiceRecordingsService,
    config: ConfigService,
  ) {
    this.allowedOrigin = config.get<string>(
      'CORS_ORIGIN',
      'http://localhost:5173',
    );
  }

  handleConnection(client: WebSocket, request: IncomingMessage): void {
    if (request.headers.origin !== this.allowedOrigin) {
      client.close(1008, 'Origin not allowed');
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.streams.get(client)?.close();
    this.streams.delete(client);
    this.recordings.delete(client); // a recording cut off by a disconnect is not saved
    this.starting.delete(client);
  }

  @SubscribeMessage(ClientEvent.Start)
  async start(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() data: StartPayload | undefined,
  ): Promise<void> {
    if (this.streams.has(client) || this.starting.has(client)) {
      return;
    }
    this.starting.add(client);

    try {
      const stream = await this.transcription.openStream(
        {
          onInterim: (text) => this.send(client, ServerEvent.Interim, { text }),
          onFinal: (text, languageCode) =>
            this.send(client, ServerEvent.Final, { text, languageCode }),
          onError: (message) =>
            this.send(client, ServerEvent.Error, { message }),
        },
        { languageCodes: this.sanitizeLanguageCodes(data?.languageCodes) },
      );

      // Cancelled while connecting: the user pressed stop or the socket closed.
      if (!this.starting.has(client) || client.readyState !== WebSocket.OPEN) {
        stream.close();
        return;
      }
      this.streams.set(client, stream);
      this.recordings.set(client, new RecordingBuffer());
      this.send(client, ServerEvent.Ready);
    } catch (err) {
      this.logger.error(
        `Could not open transcription stream: ${err instanceof Error ? err.message : String(err)}`,
      );
      this.send(client, ServerEvent.Error, {
        message: 'Could not start transcription',
      });
    } finally {
      this.starting.delete(client);
    }
  }

  @SubscribeMessage(ClientEvent.Audio)
  audio(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() data: unknown,
  ): void {
    if (typeof data !== 'string' || data.length > MAX_AUDIO_CHUNK_CHARS) {
      return;
    }
    const stream = this.streams.get(client);
    const recording = this.recordings.get(client);
    // Audio past the recording limit (or malformed) is neither kept nor transcribed.
    if (stream && recording?.append(data)) {
      stream.sendAudio(data);
    }
  }

  @SubscribeMessage(ClientEvent.Stop)
  async stop(@ConnectedSocket() client: WebSocket): Promise<void> {
    const stream = this.streams.get(client);
    const recording = this.recordings.get(client);
    this.streams.delete(client);
    this.recordings.delete(client);
    this.starting.delete(client); // cancels a start that is still connecting
    if (stream) {
      await stream.finish();
      stream.close();
    }
    const recordingId = await this.saveRecording(client, recording);
    const done: DonePayload | undefined = recordingId
      ? { recordingId }
      : undefined;
    this.send(client, ServerEvent.Done, done);
  }

  // Saving can fail without losing the transcript: "done" is then sent without an id.
  private async saveRecording(
    client: WebSocket,
    recording: RecordingBuffer | undefined,
  ): Promise<string | undefined> {
    // Nobody is left to send it with a message if the socket closed while finishing.
    if (
      !recording ||
      recording.isEmpty ||
      client.readyState !== WebSocket.OPEN
    ) {
      return undefined;
    }
    try {
      return await this.voiceRecordings.save(recording);
    } catch (err) {
      this.logger.error(
        `Could not save voice recording: ${err instanceof Error ? err.message : String(err)}`,
      );
      return undefined;
    }
  }

  private send(client: WebSocket, event: string, data?: unknown): void {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify({ event, data }));
    }
  }

  private sanitizeLanguageCodes(codes: unknown): string[] {
    if (!Array.isArray(codes)) {
      return [];
    }
    return codes
      .filter(
        (code): code is string =>
          typeof code === 'string' && LANGUAGE_CODE_PATTERN.test(code),
      )
      .slice(0, MAX_LANGUAGE_CODES);
  }
}
