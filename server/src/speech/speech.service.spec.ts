import { HttpException, HttpStatus } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { ApiError, type GoogleGenAI } from '@google/genai';
import type { Repository } from 'typeorm';
import type { MessageSpeech } from './message-speech.entity.js';
import { DAILY_LIMIT_MESSAGE, SpeechService } from './speech.service.js';

const pcmBase64 = Buffer.alloc(480).toString('base64');
const ttsResponse = {
  candidates: [
    {
      content: {
        parts: [
          { inlineData: { data: pcmBase64, mimeType: 'audio/L16;rate=24000' } },
        ],
      },
    },
  ],
};

function setup() {
  const generateContent = vi.fn().mockResolvedValue(ttsResponse);
  const cache = {
    findOneBy: vi.fn().mockResolvedValue(null),
    create: vi.fn((row: Partial<MessageSpeech>) => row),
    save: vi.fn((row: MessageSpeech) => Promise.resolve(row)),
  };
  const config = {
    get: (_key: string, fallback: string) => fallback,
  } as unknown as ConfigService;
  const service = new SpeechService(
    { models: { generateContent } } as unknown as GoogleGenAI,
    cache as unknown as Repository<MessageSpeech>,
    config,
  );
  return { service, cache, generateContent };
}

const message = { id: 'm1', content: 'നമസ്കാരം, how are you?' };

describe('SpeechService', () => {
  it('generates WAV audio on a cache miss and stores it', async () => {
    const { service, cache, generateContent } = setup();

    const result = await service.getAudio(message);

    expect(generateContent).toHaveBeenCalledTimes(1);
    expect(result.mimeType).toBe('audio/wav');
    expect(result.audio.toString('ascii', 0, 4)).toBe('RIFF');
    expect(cache.save).toHaveBeenCalledWith(
      expect.objectContaining({ messageId: 'm1', content: message.content }),
    );
  });

  it('serves cached audio without calling Gemini', async () => {
    const { service, cache, generateContent } = setup();
    const audio = Buffer.from('cached');
    cache.findOneBy.mockResolvedValue({
      messageId: 'm1',
      content: message.content,
      mimeType: 'audio/wav',
      audio,
    });

    const result = await service.getAudio(message);

    expect(result.audio).toBe(audio);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it('regenerates when the message was edited since it was cached', async () => {
    const { service, cache, generateContent } = setup();
    cache.findOneBy.mockResolvedValue({
      messageId: 'm1',
      content: 'old text',
      mimeType: 'audio/wav',
      audio: Buffer.from('old'),
    });

    await service.getAudio(message);

    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('shares one Gemini request between simultaneous calls', async () => {
    const { service, generateContent } = setup();

    await Promise.all([service.getAudio(message), service.getAudio(message)]);

    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it('turns a Gemini quota error into a 429 with a friendly message', async () => {
    const { service, generateContent } = setup();
    generateContent.mockRejectedValue(
      new ApiError({ message: 'quota', status: 429 }),
    );

    const error = await service.getAudio(message).catch((err: unknown) => err);

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    expect((error as HttpException).message).toBe(DAILY_LIMIT_MESSAGE);
  });
});
