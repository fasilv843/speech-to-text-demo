import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';

// Injection token for the shared Gemini client (used by transcription and assistant replies).
export const GEMINI_CLIENT = Symbol('GEMINI_CLIENT');

@Module({
  providers: [
    {
      provide: GEMINI_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        new GoogleGenAI({
          apiKey: config.getOrThrow<string>('GEMINI_API_KEY'),
          // The SDK defaults to "v1", which does not serve the Live API (404).
          httpOptions: { apiVersion: 'v1beta' },
        }),
    },
  ],
  exports: [GEMINI_CLIENT],
})
export class GeminiModule {}
