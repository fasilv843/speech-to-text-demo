import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeminiModule } from '../gemini/gemini.module.js';
import { TranscriptionGateway } from './transcription.gateway.js';
import { TranscriptionService } from './transcription.service.js';
import { VoiceRecording } from './voice-recording.entity.js';
import { VoiceRecordingsService } from './voice-recordings.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([VoiceRecording]), GeminiModule],
  providers: [TranscriptionService, TranscriptionGateway, VoiceRecordingsService],
  exports: [VoiceRecordingsService],
})
export class TranscriptionModule {}
