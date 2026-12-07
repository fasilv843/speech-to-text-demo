import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  StreamableFile,
} from '@nestjs/common';
import { WAV_MIME_TYPE } from '../common/wav.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import type { MessageExchange, MessageView } from './message-exchange.js';
import { MessagesService } from './messages.service.js';

@Controller('chats/:chatId/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  list(@Param('chatId', ParseUUIDPipe) chatId: string): Promise<MessageView[]> {
    return this.messagesService.listForChat(chatId);
  }

  @Post()
  send(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Body() dto: CreateMessageDto,
  ): Promise<MessageExchange> {
    return this.messagesService.send(chatId, dto);
  }

  @Patch(':id')
  editLast(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateMessageDto,
  ): Promise<MessageExchange> {
    return this.messagesService.editLast(chatId, id, dto);
  }

  // The user's original voice recording (audio/wav). It never changes once sent.
  @Get(':id/recording')
  @Header('Cache-Control', 'private, max-age=86400')
  async recording(
    @Param('chatId', ParseUUIDPipe) chatId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<StreamableFile> {
    const audio = await this.messagesService.getRecording(chatId, id);
    return new StreamableFile(audio, {
      type: WAV_MIME_TYPE,
      length: audio.length,
    });
  }
}
