import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { configureApp } from './../src/app.setup.js';
import { AssistantService } from './../src/assistant/assistant.service.js';
import { Chat } from './../src/chats/chat.entity.js';
import { ChatsModule } from './../src/chats/chats.module.js';
import { GEMINI_CLIENT } from './../src/gemini/gemini.module.js';
import { HealthModule } from './../src/health/health.module.js';
import { Message } from './../src/messages/message.entity.js';
import { MessagesModule } from './../src/messages/messages.module.js';
import { VoiceRecording } from './../src/transcription/voice-recording.entity.js';

// HTTP-layer tests (routing, validation, status codes). Repositories and Gemini are
// replaced, so these tests never touch the real database or the Gemini API.
const CHAT_ID = '0197a2a0-0000-7000-8000-000000000001';
const MESSAGE_ID = '0197a2a0-0000-7000-8000-000000000002';
const OTHER_MESSAGE_ID = '0197a2a0-0000-7000-8000-000000000003';

const chatRow = { id: CHAT_ID, name: null };

const chatRepository = {
  find: () => Promise.resolve([chatRow]),
  findOneBy: ({ id }: { id: string }) =>
    Promise.resolve(id === CHAT_ID ? { ...chatRow } : null),
  create: (data: Partial<Chat>) => data,
  save: (chat: Partial<Chat>) => Promise.resolve({ id: CHAT_ID, ...chat }),
  update: () => Promise.resolve({ affected: 1 }),
  delete: ({ id }: { id: string }) =>
    Promise.resolve({ affected: id === CHAT_ID ? 1 : 0 }),
};

const messageRepository = {
  find: () => Promise.resolve([]),
  findOne: () => Promise.resolve({ id: OTHER_MESSAGE_ID }), // the latest user message
  findOneBy: ({ id }: { id: string }) =>
    Promise.resolve(
      id === MESSAGE_ID
        ? {
            id,
            chatId: CHAT_ID,
            role: 'user',
            content: 'old',
            messageType: 'text',
          }
        : null,
    ),
  create: (data: Partial<Message>) => data,
  save: (message: Partial<Message>) =>
    Promise.resolve({ id: MESSAGE_ID, ...message }),
  delete: () => Promise.resolve({ affected: 1 }),
};
// The transaction in send() uses the same fake for saving and linking recordings.
const transactionManager = {
  save: messageRepository.save,
  update: () => Promise.resolve({ affected: 1 }),
};
Object.assign(messageRepository, {
  manager: {
    transaction: (work: (manager: unknown) => unknown) =>
      work(transactionManager),
  },
});

// No recordings are stored.
const voiceRecordingRepository = {
  find: () => Promise.resolve([]),
  delete: () => Promise.resolve({ affected: 0 }),
};

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        HealthModule,
        ChatsModule,
        MessagesModule,
      ],
    })
      .overrideProvider(getRepositoryToken(Chat))
      .useValue(chatRepository)
      .overrideProvider(getRepositoryToken(Message))
      .useValue(messageRepository)
      .overrideProvider(getRepositoryToken(VoiceRecording))
      .useValue(voiceRecordingRepository)
      .overrideProvider(GEMINI_CLIENT)
      .useValue({})
      .overrideProvider(AssistantService)
      .useValue({ generateReply: () => Promise.resolve('stub reply') })
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  it('GET /api/health', () => {
    return http().get('/api/health').expect(200).expect({ status: 'ok' });
  });

  describe('chats', () => {
    it('POST /api/chats creates a chat without a name', async () => {
      const res = await http().post('/api/chats').send({}).expect(201);
      expect(res.body).toMatchObject({ id: CHAT_ID, name: null });
    });

    it('PATCH /api/chats/:id rejects a blank name', () => {
      return http()
        .patch(`/api/chats/${CHAT_ID}`)
        .send({ name: '  ' })
        .expect(400);
    });

    it('GET /api/chats/:id rejects a non-UUID id', () => {
      return http().get('/api/chats/abc').expect(400);
    });

    it('DELETE /api/chats/:id returns 204, then 404 for an unknown chat', async () => {
      await http().delete(`/api/chats/${CHAT_ID}`).expect(204);
      await http().delete(`/api/chats/${MESSAGE_ID}`).expect(404);
    });
  });

  describe('messages', () => {
    const messagesUrl = `/api/chats/${CHAT_ID}/messages`;

    it('POST creates a voice message and returns the reply', async () => {
      const res = await http()
        .post(messagesUrl)
        .send({
          content: ' hello ',
          voiceTranscript: 'hello',
          voiceDurationMs: 1200,
        })
        .expect(201);

      expect(res.body.userMessage).toMatchObject({
        content: 'hello',
        role: 'user',
        messageType: 'voice',
      });
      expect(res.body.assistantMessage).toMatchObject({
        role: 'assistant',
        content: 'stub reply',
      });
    });

    it('POST ignores a client-sent messageType and role', async () => {
      const res = await http()
        .post(messagesUrl)
        .send({ content: 'hi', messageType: 'voice', role: 'assistant' })
        .expect(201);

      expect(res.body.userMessage).toMatchObject({
        role: 'user',
        messageType: 'text',
      });
    });

    it('POST links voice recordings and reports hasRecording', async () => {
      const res = await http()
        .post(messagesUrl)
        .send({
          content: 'hello',
          voiceTranscript: 'hello',
          voiceRecordingIds: [OTHER_MESSAGE_ID],
        })
        .expect(201);

      expect(res.body.userMessage.hasRecording).toBe(true);
      expect(res.body.assistantMessage.hasRecording).toBe(false);
    });

    it('POST rejects recording ids that are not UUIDs', () => {
      return http()
        .post(messagesUrl)
        .send({
          content: 'hello',
          voiceTranscript: 'hello',
          voiceRecordingIds: ['abc'],
        })
        .expect(400);
    });

    it('GET :id/recording returns 404 when the message has no recording', () => {
      return http().get(`${messagesUrl}/${MESSAGE_ID}/recording`).expect(404);
    });

    it('POST rejects blank content', () => {
      return http().post(messagesUrl).send({ content: '   ' }).expect(400);
    });

    it('POST to an unknown chat returns 404', () => {
      return http()
        .post(`/api/chats/${MESSAGE_ID}/messages`)
        .send({ content: 'hi' })
        .expect(404);
    });

    it('PATCH returns 409 when the message is not the last user message', () => {
      return http()
        .patch(`${messagesUrl}/${MESSAGE_ID}`)
        .send({ content: 'edited' })
        .expect(409);
    });
  });
});
