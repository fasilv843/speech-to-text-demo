import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { AssistantService } from '../assistant/assistant.service.js';
import type { Chat } from '../chats/chat.entity.js';
import type { ChatsService } from '../chats/chats.service.js';
import type { VoiceRecordingsService } from '../transcription/voice-recordings.service.js';
import type { Message } from './message.entity.js';
import { MessagesService } from './messages.service.js';

const chat = { id: 'chat-1', name: null } as Chat;

function setup() {
  const save = vi.fn((message: Message) =>
    Promise.resolve(Object.assign(message, { id: message.id ?? 'new-id' })),
  );
  const manager = { save };
  const repository = {
    create: vi.fn((data: Partial<Message>) => data as Message),
    save,
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn(),
    findOneBy: vi.fn(),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
    manager: {
      transaction: vi.fn((work: (m: typeof manager) => unknown) =>
        work(manager),
      ),
    },
  };
  const recordings = {
    linkToMessage: vi.fn().mockResolvedValue(0),
    messageIdsWithRecordings: vi.fn().mockResolvedValue(new Set()),
    getAudio: vi.fn().mockResolvedValue(null),
  };
  const chats = {
    findOne: vi.fn().mockResolvedValue(chat),
    recordActivity: vi.fn().mockResolvedValue(undefined),
  };
  const assistant = {
    generateReply: vi.fn().mockResolvedValue('assistant reply'),
  };
  const service = new MessagesService(
    repository as unknown as Repository<Message>,
    chats as unknown as ChatsService,
    assistant as unknown as AssistantService,
    recordings as unknown as VoiceRecordingsService,
  );
  return { repository, manager, chats, assistant, recordings, service };
}

describe('MessagesService', () => {
  describe('send', () => {
    it('stores a typed message as "text" and returns the reply', async () => {
      const { service, chats } = setup();

      const result = await service.send('chat-1', { content: 'hello' });

      expect(result.userMessage).toMatchObject({
        chatId: 'chat-1',
        role: 'user',
        content: 'hello',
        messageType: 'text',
        voiceTranscript: null,
      });
      expect(result.assistantMessage).toMatchObject({
        role: 'assistant',
        content: 'assistant reply',
        messageType: 'text',
      });
      expect(chats.recordActivity).toHaveBeenCalledWith(chat, 'hello');
    });

    it('stores an unchanged transcript as "voice"', async () => {
      const { service } = setup();

      const { userMessage } = await service.send('chat-1', {
        content: 'mujhe report chahiye',
        voiceTranscript: 'mujhe report chahiye',
        voiceDurationMs: 2400,
      });

      expect(userMessage.messageType).toBe('voice');
      expect(userMessage.voiceDurationMs).toBe(2400);
    });

    it('stores a changed transcript as "voice_edited" and keeps the original', async () => {
      const { service } = setup();

      const { userMessage } = await service.send('chat-1', {
        content: 'report by Tuesday',
        voiceTranscript: 'report by Monday',
      });

      expect(userMessage.messageType).toBe('voice_edited');
      expect(userMessage.voiceTranscript).toBe('report by Monday');
    });

    it('rejects voice details without a transcript', async () => {
      const { service } = setup();

      await expect(
        service.send('chat-1', { content: 'hi', voiceDurationMs: 1000 }),
      ).rejects.toThrow(BadRequestException);
      await expect(
        service.send('chat-1', { content: 'hi', voiceRecordingIds: ['r1'] }),
      ).rejects.toThrow(BadRequestException);
    });

    it('links the recordings to the new message in the same transaction', async () => {
      const { service, manager, recordings } = setup();
      recordings.linkToMessage.mockResolvedValue(2);

      const { userMessage } = await service.send('chat-1', {
        content: 'hello',
        voiceTranscript: 'hello',
        voiceRecordingIds: ['r1', 'r2'],
      });

      expect(recordings.linkToMessage).toHaveBeenCalledWith(
        manager,
        ['r1', 'r2'],
        'new-id',
      );
      expect(userMessage.hasRecording).toBe(true);
    });

    it('still sends the message when no recording could be linked', async () => {
      const { service } = setup();

      const result = await service.send('chat-1', {
        content: 'hello',
        voiceTranscript: 'hello',
        voiceRecordingIds: ['expired'],
      });

      expect(result.userMessage.hasRecording).toBe(false);
      expect(result.assistantMessage?.hasRecording).toBe(false);
    });

    it('sends recent history oldest first to the assistant', async () => {
      const { service, repository, assistant } = setup();
      // The repository returns newest first.
      repository.find.mockResolvedValue([
        { role: 'user', content: 'second' },
        { role: 'assistant', content: 'reply 1' },
        { role: 'user', content: 'first' },
      ]);

      await service.send('chat-1', { content: 'second' });

      expect(assistant.generateReply).toHaveBeenCalledWith([
        { role: 'user', content: 'first' },
        { role: 'assistant', content: 'reply 1' },
        { role: 'user', content: 'second' },
      ]);
    });

    it('keeps the user message and reports replyError when the reply fails', async () => {
      const { service, assistant } = setup();
      assistant.generateReply.mockRejectedValue(new Error('quota'));

      const result = await service.send('chat-1', { content: 'hello' });

      expect(result.userMessage.content).toBe('hello');
      expect(result.assistantMessage).toBeNull();
      expect(result.replyError).toEqual(expect.any(String));
    });
  });

  describe('listForChat', () => {
    it('marks the voice messages that have a recording', async () => {
      const { service, repository, recordings } = setup();
      repository.find.mockResolvedValue([
        { id: 'm1', messageType: 'voice' },
        { id: 'm2', messageType: 'text' },
        { id: 'm3', messageType: 'voice_edited' },
      ]);
      recordings.messageIdsWithRecordings.mockResolvedValue(new Set(['m1']));

      const messages = await service.listForChat('chat-1');

      // Typed messages never have audio, so they are not looked up.
      expect(recordings.messageIdsWithRecordings).toHaveBeenCalledWith([
        'm1',
        'm3',
      ]);
      expect(messages.map((m) => m.hasRecording)).toEqual([true, false, false]);
    });
  });

  describe('getRecording', () => {
    it('throws NotFound when the message has no recording', async () => {
      const { service, repository } = setup();
      repository.findOneBy.mockResolvedValue({ id: 'm1', chatId: 'chat-1' });

      await expect(service.getRecording('chat-1', 'm1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('editLast', () => {
    // A fresh object per test, because editLast mutates the message.
    const lastVoiceMessage = () =>
      ({
        id: 'm2',
        chatId: 'chat-1',
        role: 'user',
        content: 'old',
        messageType: 'voice',
        voiceTranscript: 'old',
        createdAt: new Date('2026-11-29T10:00:00Z'),
      }) as Message;

    it('updates the last user message, replaces its reply and regenerates', async () => {
      const { service, repository, assistant } = setup();
      repository.findOneBy.mockResolvedValue(lastVoiceMessage());
      repository.findOne.mockResolvedValue({ id: 'm2' });

      const result = await service.editLast('chat-1', 'm2', { content: 'new' });

      expect(result.userMessage).toMatchObject({
        content: 'new',
        messageType: 'voice_edited',
        voiceTranscript: 'old',
      });
      expect(repository.delete).toHaveBeenCalledWith(
        expect.objectContaining({ chatId: 'chat-1', role: 'assistant' }),
      );
      expect(assistant.generateReply).toHaveBeenCalled();
      expect(result.assistantMessage?.content).toBe('assistant reply');
    });

    it('rejects editing a message that is not the last user message', async () => {
      const { service, repository } = setup();
      repository.findOneBy.mockResolvedValue(lastVoiceMessage());
      repository.findOne.mockResolvedValue({ id: 'm9' });

      await expect(
        service.editLast('chat-1', 'm2', { content: 'new' }),
      ).rejects.toThrow(ConflictException);
    });

    it('throws NotFound for a message outside the chat', async () => {
      const { service, repository } = setup();
      repository.findOneBy.mockResolvedValue(null);

      await expect(
        service.editLast('chat-1', 'missing', { content: 'x' }),
      ).rejects.toThrow(NotFoundException);
    });
  });
});
