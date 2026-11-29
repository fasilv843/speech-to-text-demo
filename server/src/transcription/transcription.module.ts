import { Module } from '@nestjs/common';
import { GeminiModule } from '../gemini/gemini.module.js';
import { TranscriptionGateway } from './transcription.gateway.js';
import { TranscriptionService } from './transcription.service.js';

@Module({
  imports: [GeminiModule],
  providers: [TranscriptionService, TranscriptionGateway],
})
export class TranscriptionModule {}
