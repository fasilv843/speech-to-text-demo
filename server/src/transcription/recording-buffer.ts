// Audio from the browser: 16 kHz, mono, 16-bit PCM (see transcription.events.ts).
export const RECORDING_SAMPLE_RATE = 16000;
const BYTES_PER_SAMPLE = 2;
const BYTES_PER_SECOND = RECORDING_SAMPLE_RATE * BYTES_PER_SAMPLE;

// The client stops at 5 minutes; the extra seconds cover chunks still in flight.
const MAX_RECORDING_SECONDS = 5 * 60 + 10;
export const MAX_RECORDING_BYTES = MAX_RECORDING_SECONDS * BYTES_PER_SECOND;

// Collects the PCM chunks of one recording in memory until it is saved.
export class RecordingBuffer {
  private readonly chunks: Buffer[] = [];
  private bytes = 0;

  constructor(private readonly maxBytes: number = MAX_RECORDING_BYTES) {}

  // Returns false (and keeps nothing) for a malformed chunk or once the recording is full.
  append(base64Pcm: string): boolean {
    const chunk = Buffer.from(base64Pcm, 'base64');
    if (
      chunk.length === 0 ||
      chunk.length % BYTES_PER_SAMPLE !== 0 ||
      this.bytes + chunk.length > this.maxBytes
    ) {
      return false;
    }
    this.chunks.push(chunk);
    this.bytes += chunk.length;
    return true;
  }

  get isEmpty(): boolean {
    return this.bytes === 0;
  }

  get durationMs(): number {
    return Math.round((this.bytes / BYTES_PER_SECOND) * 1000);
  }

  toPcm(): Buffer {
    return Buffer.concat(this.chunks, this.bytes);
  }
}
