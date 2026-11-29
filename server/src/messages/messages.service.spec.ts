import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { Message } from './message.entity.js';
import { MessagesService } from './messages.service.js';

function createRepositoryMock() {
  return {
    create: vi.fn((data: Partial<Message>) => data as Message),
    save: vi.fn((message: Message) => Promise.resolve(message)),
    findOneBy: vi.fn(),
    findAndCount: vi.fn(),
    delete: vi.fn(),
  };
}

describe('MessagesService', () => {
  let repository: ReturnType<typeof createRepositoryMock>;
  let service: MessagesService;

  beforeEach(() => {
    repository = createRepositoryMock();
    service = new MessagesService(repository as unknown as Repository<Message>);
  });

  describe('create', () => {
    it('stores a typed message as "text" with no voice fields', async () => {
      const message = await service.create({ content: 'hello' });

      expect(message).toMatchObject({
        content: 'hello',
        messageType: 'text',
        voiceTranscript: null,
        voiceDurationMs: null,
        voiceLanguage: null,
      });
    });

    it('stores an unchanged transcript as "voice"', async () => {
      const message = await service.create({
        content: 'mujhe report chahiye',
        voiceTranscript: 'mujhe report chahiye',
        voiceDurationMs: 2400,
      });

      expect(message.messageType).toBe('voice');
      expect(message.voiceDurationMs).toBe(2400);
    });

    it('stores a changed transcript as "voice_edited" and keeps the original', async () => {
      const message = await service.create({
        content: 'report by Tuesday',
        voiceTranscript: 'report by Monday',
      });

      expect(message.messageType).toBe('voice_edited');
      expect(message.voiceTranscript).toBe('report by Monday');
    });

    it('rejects voice details without a transcript', () => {
      expect(() =>
        service.create({ content: 'hi', voiceDurationMs: 1000 }),
      ).toThrow(BadRequestException);
    });
  });

  describe('update', () => {
    it('turns an edited "voice" message into "voice_edited"', async () => {
      repository.findOneBy.mockResolvedValue({
        id: '1',
        content: 'old',
        messageType: 'voice',
        voiceTranscript: 'old',
      });

      const message = await service.update('1', { content: 'new' });

      expect(message).toMatchObject({
        content: 'new',
        messageType: 'voice_edited',
        voiceTranscript: 'old',
      });
    });

    it('keeps a "text" message as "text"', async () => {
      repository.findOneBy.mockResolvedValue({
        id: '1',
        content: 'old',
        messageType: 'text',
        voiceTranscript: null,
      });

      const message = await service.update('1', { content: 'new' });

      expect(message.messageType).toBe('text');
    });

    it('throws NotFound for an unknown id', async () => {
      repository.findOneBy.mockResolvedValue(null);

      await expect(service.update('missing', { content: 'x' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  it('remove throws NotFound when nothing was deleted', async () => {
    repository.delete.mockResolvedValue({ affected: 0 });

    await expect(service.remove('missing')).rejects.toThrow(NotFoundException);
  });
});
