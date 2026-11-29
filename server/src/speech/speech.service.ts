import {
  BadGatewayException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { ApiError, Modality, type GoogleGenAI } from '@google/genai';
import { Repository } from 'typeorm';
import { GEMINI_CLIENT } from '../gemini/gemini.module.js';
import type { Message } from '../messages/message.entity.js';
import { MessageSpeech } from './message-speech.entity.js';
import { toWav } from './wav.js';

const DEFAULT_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const DEFAULT_TTS_VOICE = 'Kore';
const TTS_TIMEOUT_MS = 60_000;
const WAV_MIME_TYPE = 'audio/wav';

export const DAILY_LIMIT_MESSAGE =
  'Daily voice limit reached (free tier). Try again tomorrow.';

export interface SpeechAudio {
  audio: Buffer;
  mimeType: string;
}

// Reads messages aloud with Gemini TTS. Gemini detects the language itself, so Malayalam,
// Hindi, English and mixed text all work. Audio is cached per message in Postgres.
@Injectable()
export class SpeechService {
  private readonly logger = new Logger(SpeechService.name);
  private readonly model: string;
  private readonly voice: string;
  // Requests already running, so a double click doesn't spend two of the free daily requests.
  private readonly inFlight = new Map<string, Promise<SpeechAudio>>();

  constructor(
    @Inject(GEMINI_CLIENT) private readonly ai: GoogleGenAI,
    @InjectRepository(MessageSpeech)
    private readonly cache: Repository<MessageSpeech>,
    config: ConfigService,
  ) {
    this.model = config.get<string>('GEMINI_TTS_MODEL', DEFAULT_TTS_MODEL);
    this.voice = config.get<string>('GEMINI_TTS_VOICE', DEFAULT_TTS_VOICE);
  }

  async getAudio(
    message: Pick<Message, 'id' | 'content'>,
  ): Promise<SpeechAudio> {
    const cached = await this.cache.findOneBy({ messageId: message.id });
    if (cached && cached.content === message.content) {
      return { audio: cached.audio, mimeType: cached.mimeType };
    }

    const key = `${message.id}:${message.content}`;
    let pending = this.inFlight.get(key);
    if (!pending) {
      pending = this.generateAndStore(message).finally(() =>
        this.inFlight.delete(key),
      );
      this.inFlight.set(key, pending);
    }
    return pending;
  }

  private async generateAndStore(
    message: Pick<Message, 'id' | 'content'>,
  ): Promise<SpeechAudio> {
    const audio = await this.synthesize(message.content);
    await this.cache.save(
      this.cache.create({
        messageId: message.id,
        content: message.content,
        mimeType: WAV_MIME_TYPE,
        audio,
      }),
    );
    return { audio, mimeType: WAV_MIME_TYPE };
  }

  private async synthesize(text: string): Promise<Buffer> {
    try {
      const response = await this.ai.models.generateContent({
        model: this.model,
        // Only the text: an instruction like "read this aloud" would be spoken too.
        contents: [{ role: 'user', parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: this.voice } },
          },
          abortSignal: AbortSignal.timeout(TTS_TIMEOUT_MS),
        },
      });

      const inline = response.candidates?.[0]?.content?.parts?.find(
        (part) => part.inlineData?.data,
      )?.inlineData;
      if (!inline?.data) {
        throw new Error('Gemini returned no audio');
      }
      return toWav(Buffer.from(inline.data, 'base64'), inline.mimeType ?? '');
    } catch (err) {
      if (err instanceof ApiError && err.status === 429) {
        throw new HttpException(
          DAILY_LIMIT_MESSAGE,
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      this.logger.warn(
        `Speech generation failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      throw new BadGatewayException('Could not generate speech');
    }
  }
}
