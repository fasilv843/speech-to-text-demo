import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Modality, type GoogleGenAI } from '@google/genai';
import { GEMINI_CLIENT } from '../gemini/gemini.module.js';
import {
  LiveTranscriptionStream,
  type TranscriptionHandlers,
  type TranscriptionStream,
} from './live-transcription-stream.js';

const DEFAULT_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe-live';

export interface TranscriptionOptions {
  languageCodes?: string[];
}

// The only place that talks to Gemini Live. Swap this to change the speech-to-text provider.
@Injectable()
export class TranscriptionService {
  private readonly model: string;

  constructor(
    @Inject(GEMINI_CLIENT) private readonly ai: GoogleGenAI,
    config: ConfigService,
  ) {
    this.model = config.get<string>(
      'GEMINI_TRANSCRIBE_MODEL',
      DEFAULT_TRANSCRIBE_MODEL,
    );
  }

  async openStream(
    handlers: TranscriptionHandlers,
    options: TranscriptionOptions = {},
  ): Promise<TranscriptionStream> {
    const stream = new LiveTranscriptionStream(handlers);

    const session = await this.ai.live.connect({
      model: this.model,
      config: {
        responseModalities: [Modality.TEXT],
        // Empty list = automatic language detection, including Hindi/English code-switching.
        inputAudioTranscription: { languageCodes: options.languageCodes ?? [] },
      },
      callbacks: {
        onmessage: (message) => stream.handleMessage(message),
        onerror: (event) => stream.handleError(event.message),
        onclose: (event) => stream.handleClose(event.reason),
      },
    });

    stream.attach(session);
    return stream;
  }
}
