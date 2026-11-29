import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Chat } from './chat.entity.js';
import { deriveChatName } from './chat-name.js';
import { CreateChatDto } from './dto/create-chat.dto.js';
import { UpdateChatDto } from './dto/update-chat.dto.js';

const CHAT_LIST_LIMIT = 200;

@Injectable()
export class ChatsService {
  constructor(
    @InjectRepository(Chat) private readonly chats: Repository<Chat>,
  ) {}

  list(): Promise<Chat[]> {
    return this.chats.find({
      order: { updatedAt: 'DESC', id: 'DESC' },
      take: CHAT_LIST_LIMIT,
    });
  }

  create(dto: CreateChatDto): Promise<Chat> {
    return this.chats.save(this.chats.create({ name: dto.name ?? null }));
  }

  async findOne(id: string): Promise<Chat> {
    const chat = await this.chats.findOneBy({ id });
    if (!chat) {
      throw new NotFoundException(`Chat ${id} not found`);
    }
    return chat;
  }

  async rename(id: string, { name }: UpdateChatDto): Promise<Chat> {
    const chat = await this.findOne(id);
    chat.name = name;
    return this.chats.save(chat);
  }

  async remove(id: string): Promise<void> {
    const { affected } = await this.chats.delete({ id });
    if (!affected) {
      throw new NotFoundException(`Chat ${id} not found`);
    }
  }

  // Called when a user message is added: names an unnamed chat and bumps it to the top.
  async recordActivity(chat: Chat, latestContent: string): Promise<void> {
    await this.chats.update(chat.id, {
      name: chat.name ?? deriveChatName(latestContent),
      updatedAt: new Date(),
    });
  }
}
