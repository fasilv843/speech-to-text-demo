import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { MoreThan, Repository } from 'typeorm';
import { AssistantService } from '../assistant/assistant.service.js';
import { ChatsService } from '../chats/chats.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import type { MessageExchange } from './message-exchange.js';
import { Message } from './message.entity.js';
import {
  CHAT_MESSAGES_LIMIT,
  REPLY_CONTEXT_MESSAGES,
  type MessageType,
} from './messages.constants.js';

const REPLY_FAILED_MESSAGE =
  'Could not generate a reply. Edit your last message to try again.';

@Injectable()
export class MessagesService {
  private readonly logger = new Logger(MessagesService.name);

  constructor(
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    private readonly chats: ChatsService,
    private readonly assistant: AssistantService,
  ) {}

  async findInChat(chatId: string, messageId: string): Promise<Message> {
    const message = await this.messages.findOneBy({ id: messageId, chatId });
    if (!message) {
      throw new NotFoundException(`Message ${messageId} not found`);
    }
    return message;
  }

  // Oldest first, as shown in the conversation.
  async listForChat(chatId: string): Promise<Message[]> {
    await this.chats.findOne(chatId);
    return this.messages.find({
      where: { chatId },
      order: { createdAt: 'ASC', id: 'ASC' },
      take: CHAT_MESSAGES_LIMIT,
    });
  }

  async send(chatId: string, dto: CreateMessageDto): Promise<MessageExchange> {
    const { content, voiceTranscript, voiceDurationMs, voiceLanguage } = dto;
    if (
      voiceTranscript === undefined &&
      (voiceDurationMs !== undefined || voiceLanguage !== undefined)
    ) {
      throw new BadRequestException(
        'voiceDurationMs and voiceLanguage require voiceTranscript',
      );
    }

    const chat = await this.chats.findOne(chatId);
    const userMessage = await this.messages.save(
      this.messages.create({
        chatId,
        role: 'user',
        content,
        messageType: this.resolveCreatedType(content, voiceTranscript),
        voiceTranscript: voiceTranscript ?? null,
        voiceDurationMs: voiceDurationMs ?? null,
        voiceLanguage: voiceLanguage ?? null,
      }),
    );
    await this.chats.recordActivity(chat, content);

    return { userMessage, ...(await this.reply(chatId)) };
  }

  // Only the chat's latest user message can be edited. Its old reply is replaced.
  async editLast(
    chatId: string,
    messageId: string,
    { content }: UpdateMessageDto,
  ): Promise<MessageExchange> {
    const chat = await this.chats.findOne(chatId);
    const message = await this.findInChat(chatId, messageId);

    const lastUserMessage = await this.messages.findOne({
      where: { chatId, role: 'user' },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    if (lastUserMessage?.id !== message.id) {
      throw new ConflictException('Only the last user message can be edited');
    }

    if (content !== message.content) {
      message.content = content;
      if (message.messageType === 'voice') {
        message.messageType = 'voice_edited';
      }
    }
    const userMessage = await this.messages.save(message);

    // Remove the reply (or replies) that answered the old text.
    await this.messages.delete({
      chatId,
      role: 'assistant',
      createdAt: MoreThan(message.createdAt),
    });
    await this.chats.recordActivity(chat, content);

    return { userMessage, ...(await this.reply(chatId)) };
  }

  private async reply(
    chatId: string,
  ): Promise<Omit<MessageExchange, 'userMessage'>> {
    const recent = await this.messages.find({
      where: { chatId },
      order: { createdAt: 'DESC', id: 'DESC' },
      take: REPLY_CONTEXT_MESSAGES,
    });
    const history = recent
      .reverse()
      .map(({ role, content }) => ({ role, content }));

    try {
      const text = await this.assistant.generateReply(history);
      const assistantMessage = await this.messages.save(
        this.messages.create({
          chatId,
          role: 'assistant',
          content: text,
          messageType: 'text',
          voiceTranscript: null,
          voiceDurationMs: null,
          voiceLanguage: null,
        }),
      );
      return { assistantMessage };
    } catch (err) {
      this.logger.warn(
        `Reply generation failed for chat ${chatId}: ${err instanceof Error ? err.message : String(err)}`,
      );
      return { assistantMessage: null, replyError: REPLY_FAILED_MESSAGE };
    }
  }

  // The server decides the type, so the client can't send a wrong one.
  private resolveCreatedType(
    content: string,
    voiceTranscript?: string,
  ): MessageType {
    if (voiceTranscript === undefined) {
      return 'text';
    }
    return content === voiceTranscript ? 'voice' : 'voice_edited';
  }
}
