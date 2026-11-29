import type { LiveServerMessage } from '@google/genai';
import {
  LiveTranscriptionStream,
  type TranscriptionHandlers,
} from './live-transcription-stream.js';

const timing = { quietMs: 1000, maxWaitMs: 5000 };

function transcriptMessage(
  kind: 'inputTranscription' | 'interimInputTranscription',
  text: string,
): LiveServerMessage {
  return { serverContent: { [kind]: { text } } } as unknown as LiveServerMessage;
}

function setup() {
  const handlers = {
    onInterim: vi.fn<TranscriptionHandlers['onInterim']>(),
    onFinal: vi.fn<TranscriptionHandlers['onFinal']>(),
    onError: vi.fn<TranscriptionHandlers['onError']>(),
  };
  const session = { sendRealtimeInput: vi.fn(), close: vi.fn() };
  const stream = new LiveTranscriptionStream(handlers, timing);
  stream.attach(session);
  return { handlers, session, stream };
}

describe('LiveTranscriptionStream', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('forwards audio as 16 kHz PCM', () => {
    const { stream, session } = setup();

    stream.sendAudio('AAAA');

    expect(session.sendRealtimeInput).toHaveBeenCalledWith({
      audio: { data: 'AAAA', mimeType: 'audio/pcm;rate=16000' },
    });
  });

  it('passes interim and final transcripts to the handlers', () => {
    const { stream, handlers } = setup();

    stream.handleMessage(
      transcriptMessage('interimInputTranscription', 'namas'),
    );
    stream.handleMessage(transcriptMessage('inputTranscription', 'namaste'));

    expect(handlers.onInterim).toHaveBeenCalledWith('namas');
    expect(handlers.onFinal).toHaveBeenCalledWith('namaste', undefined);
  });

  it('finish ends the audio and waits until transcripts go quiet', async () => {
    const { stream, session } = setup();
    let done = false;
    const finished = stream.finish().then(() => (done = true));

    expect(session.sendRealtimeInput).toHaveBeenCalledWith({
      audioStreamEnd: true,
    });

    await vi.advanceTimersByTimeAsync(800);
    stream.handleMessage(transcriptMessage('inputTranscription', 'late words'));
    await vi.advanceTimersByTimeAsync(800);
    expect(done).toBe(false); // the late transcript restarted the quiet timer

    await vi.advanceTimersByTimeAsync(300);
    await finished;
    expect(done).toBe(true);
  });

  it('finish never waits longer than maxWaitMs', async () => {
    const { stream } = setup();
    const finished = stream.finish();

    for (let elapsed = 0; elapsed < 5000; elapsed += 500) {
      stream.handleMessage(transcriptMessage('interimInputTranscription', '…'));
      await vi.advanceTimersByTimeAsync(500);
    }

    await expect(finished).resolves.toBeUndefined();
  });

  it('reports an unexpected close as an error', () => {
    const { stream, handlers } = setup();

    stream.handleClose('quota exceeded');

    expect(handlers.onError).toHaveBeenCalledWith('quota exceeded');
  });

  it('ignores audio after close', () => {
    const { stream, session } = setup();

    stream.close();
    stream.sendAudio('AAAA');

    expect(session.close).toHaveBeenCalled();
    expect(session.sendRealtimeInput).not.toHaveBeenCalled();
  });
});
