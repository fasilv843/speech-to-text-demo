import { INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { configureApp } from './../src/app.setup.js';
import { HealthModule } from './../src/health/health.module.js';
import { Message } from './../src/messages/message.entity.js';
import { MessagesModule } from './../src/messages/messages.module.js';

// HTTP-layer tests (routing, validation, status codes). The repository is replaced,
// so these tests never touch the real database.
const repositoryStub = {
  create: (data: Partial<Message>) => data,
  save: (message: Partial<Message>) =>
    Promise.resolve({ id: '0197a2a0-0000-7000-8000-000000000000', ...message }),
  findOneBy: () => Promise.resolve(null),
  findAndCount: () => Promise.resolve([[], 0]),
  delete: () => Promise.resolve({ affected: 0 }),
};

describe('API (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true, ignoreEnvFile: true }),
        HealthModule,
        MessagesModule,
      ],
    })
      .overrideProvider(getRepositoryToken(Message))
      .useValue(repositoryStub)
      .compile();

    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /api/health', () => {
    return request(app.getHttpServer())
      .get('/api/health')
      .expect(200)
      .expect({ status: 'ok' });
  });

  it('POST /api/messages creates a voice message', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/messages')
      .send({
        content: '  hello  ',
        voiceTranscript: 'hello',
        voiceDurationMs: 1200,
      })
      .expect(201);

    expect(res.body).toMatchObject({
      content: 'hello',
      messageType: 'voice',
      voiceDurationMs: 1200,
    });
  });

  it('POST /api/messages rejects blank content', () => {
    return request(app.getHttpServer())
      .post('/api/messages')
      .send({ content: '   ' })
      .expect(400);
  });

  it('POST /api/messages ignores a client-sent messageType', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/messages')
      .send({ content: 'hi', messageType: 'voice' })
      .expect(201);

    expect(res.body.messageType).toBe('text');
  });

  it('GET /api/messages applies default paging', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/messages')
      .expect(200);

    expect(res.body).toEqual({ items: [], total: 0, page: 1, limit: 20 });
  });

  it('GET /api/messages rejects an invalid limit', () => {
    return request(app.getHttpServer())
      .get('/api/messages?limit=500')
      .expect(400);
  });

  it('GET /api/messages/:id rejects a non-UUID id', () => {
    return request(app.getHttpServer()).get('/api/messages/abc').expect(400);
  });

  it('DELETE /api/messages/:id returns 404 for an unknown id', () => {
    return request(app.getHttpServer())
      .delete('/api/messages/0197a2a0-0000-7000-8000-000000000001')
      .expect(404);
  });
});
