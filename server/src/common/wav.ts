export const WAV_MIME_TYPE = 'audio/wav';

const WAV_HEADER_BYTES = 44;
const DEFAULT_SAMPLE_RATE = 24000;

function isWav(data: Buffer): boolean {
  return (
    data.length >= 12 &&
    data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WAVE'
  );
}

// Wraps raw 16-bit mono PCM (e.g. "audio/L16;codec=pcm;rate=24000") in a WAV header,
// because browsers can't play raw PCM. Data that is already WAV is returned unchanged.
export function toWav(data: Buffer, mimeType: string): Buffer {
  if (isWav(data)) {
    return data;
  }

  const sampleRate = Number(
    /rate=(\d+)/.exec(mimeType)?.[1] ?? DEFAULT_SAMPLE_RATE,
  );
  const channels = 1;
  const bytesPerSample = 2;
  const header = Buffer.alloc(WAV_HEADER_BYTES);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16); // fmt chunk size
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * channels * bytesPerSample, 28); // byte rate
  header.writeUInt16LE(channels * bytesPerSample, 32); // block align
  header.writeUInt16LE(bytesPerSample * 8, 34); // bits per sample
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(data.length, 40);

  return Buffer.concat([header, data]);
}

// The PCM samples of a WAV made by toWav (which always writes a 44-byte header).
export function pcmFromWav(wav: Buffer): Buffer {
  if (!isWav(wav) || wav.length < WAV_HEADER_BYTES) {
    throw new Error('Not a WAV file');
  }
  return wav.subarray(WAV_HEADER_BYTES);
}
