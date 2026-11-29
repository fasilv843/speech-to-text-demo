import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GeminiModule } from '../gemini/gemini.module.js';
import { MessagesModule } from '../messages/messages.module.js';
import { MessageSpeech } from './message-speech.entity.js';
import { SpeechController } from './speech.controller.js';
import { SpeechService } from './speech.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([MessageSpeech]),
    GeminiModule,
    MessagesModule,
  ],
  controllers: [SpeechController],
  providers: [SpeechService],
})
export class SpeechModule {}
