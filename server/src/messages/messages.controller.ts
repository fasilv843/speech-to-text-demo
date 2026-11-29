import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import type { MessageExchange } from './message-exchange.js';
import { Message } from './message.entity.js';
import { MessagesService } from './messages.service.js';

@Controller('chats/:chatId/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  list(@Param('chatId', ParseUUIDPipe) chatId: string): Promise<Message[]> {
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
}
