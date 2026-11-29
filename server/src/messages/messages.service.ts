import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { escapeLike } from '../common/escape-like.js';
import type { Paginated } from '../common/paginated.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto.js';
import { UpdateMessageDto } from './dto/update-message.dto.js';
import { Message } from './message.entity.js';
import type { MessageType } from './messages.constants.js';

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message) private readonly messages: Repository<Message>,
  ) {}

  create(dto: CreateMessageDto): Promise<Message> {
    const { content, voiceTranscript, voiceDurationMs, voiceLanguage } = dto;

    if (
      voiceTranscript === undefined &&
      (voiceDurationMs !== undefined || voiceLanguage !== undefined)
    ) {
      throw new BadRequestException(
        'voiceDurationMs and voiceLanguage require voiceTranscript',
      );
    }

    const message = this.messages.create({
      content,
      messageType: this.resolveCreatedType(content, voiceTranscript),
      voiceTranscript: voiceTranscript ?? null,
      voiceDurationMs: voiceDurationMs ?? null,
      voiceLanguage: voiceLanguage ?? null,
    });
    return this.messages.save(message);
  }

  async findAll({
    search,
    page,
    limit,
  }: ListMessagesQueryDto): Promise<Paginated<Message>> {
    const [items, total] = await this.messages.findAndCount({
      where: search ? { content: ILike(`%${escapeLike(search)}%`) } : {},
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }

  async findOne(id: string): Promise<Message> {
    const message = await this.messages.findOneBy({ id });
    if (!message) {
      throw new NotFoundException(`Message ${id} not found`);
    }
    return message;
  }

  async update(id: string, { content }: UpdateMessageDto): Promise<Message> {
    const message = await this.findOne(id);
    if (content === message.content) {
      return message;
    }

    message.content = content;
    if (message.messageType === 'voice') {
      message.messageType = 'voice_edited';
    }
    return this.messages.save(message);
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.messages.delete({ id });
    if (!affected) {
      throw new NotFoundException(`Message ${id} not found`);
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
