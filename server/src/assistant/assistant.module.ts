import { Module } from '@nestjs/common';
import { GeminiModule } from '../gemini/gemini.module.js';
import { AssistantService } from './assistant.service.js';

@Module({
  imports: [GeminiModule],
  providers: [AssistantService],
  exports: [AssistantService],
})
export class AssistantModule {}
