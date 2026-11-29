import {
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  StreamableFile,
} from '@nestjs/common';
import { MessagesService } from '../messages/messages.service.js';
import { SpeechService } from './speech.service.js';

@Controller('chats/:chatId/messages/:id/speech')
export class SpeechController {
  constructor(
    private readonly messages: MessagesService,
    private readonly speech: SpeechService,
  ) {}

  // Returns the message read aloud as audio/wav (generated once, then served from the cache).
  @Get()
  @Header('Cache-Control', 'private, max-age=86400')
  async read(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const message = await this.messages.findInChat(chatId, id);
    const { audio, mimeType } = await this.speech.getAudio(message);
    return new StreamableFile(audio, { type: mimeType, length: audio.length });
  }
}
