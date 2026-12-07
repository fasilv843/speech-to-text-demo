import { pcmFromWav, toWav } from './wav.js';

describe('toWav', () => {
  it('adds a 44-byte PCM header using the rate from the mime type', () => {
    const pcm = Buffer.alloc(480); // 10 ms of 24 kHz PCM16

    const wav = toWav(pcm, 'audio/L16;codec=pcm;rate=24000');

    expect(wav.length).toBe(44 + 480);
    expect(wav.toString('ascii', 0, 4)).toBe('RIFF');
    expect(wav.toString('ascii', 8, 12)).toBe('WAVE');
    expect(wav.readUInt32LE(24)).toBe(24000); // sample rate
    expect(wav.readUInt16LE(34)).toBe(16); // bits per sample
    expect(wav.readUInt32LE(40)).toBe(480); // data size
  });

  it('returns data that is already a WAV file unchanged', () => {
    const existing = toWav(Buffer.alloc(100), 'audio/L16;rate=16000');

    expect(toWav(existing, 'audio/wav')).toBe(existing);
  });
});

describe('pcmFromWav', () => {
  it('returns the samples that toWav wrapped', () => {
    const pcm = Buffer.from([1, 2, 3, 4]);

    expect(pcmFromWav(toWav(pcm, 'audio/L16;rate=16000'))).toEqual(pcm);
  });

  it('rejects data that is not WAV', () => {
    expect(() => pcmFromWav(Buffer.alloc(100))).toThrow();
  });
});
