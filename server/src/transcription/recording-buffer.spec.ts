import { RecordingBuffer } from './recording-buffer.js';

const base64 = (bytes: number) => Buffer.alloc(bytes, 1).toString('base64');

describe('RecordingBuffer', () => {
  it('joins the chunks in order and works out the duration', () => {
    const buffer = new RecordingBuffer();
    buffer.append(Buffer.from([1, 2]).toString('base64'));
    buffer.append(Buffer.from([3, 4]).toString('base64'));

    expect(buffer.toPcm()).toEqual(Buffer.from([1, 2, 3, 4]));

    const second = new RecordingBuffer();
    second.append(base64(32000)); // 1 s of 16 kHz PCM16
    expect(second.durationMs).toBe(1000);
  });

  it('starts empty', () => {
    expect(new RecordingBuffer().isEmpty).toBe(true);
  });

  it('rejects chunks once the limit would be passed', () => {
    const buffer = new RecordingBuffer(6);

    expect(buffer.append(base64(4))).toBe(true);
    expect(buffer.append(base64(4))).toBe(false);
    expect(buffer.append(base64(2))).toBe(true);
    expect(buffer.toPcm().length).toBe(6);
  });

  it('rejects empty chunks and chunks with half a sample', () => {
    const buffer = new RecordingBuffer();

    expect(buffer.append('')).toBe(false);
    expect(buffer.append(base64(3))).toBe(false);
    expect(buffer.isEmpty).toBe(true);
  });
});
