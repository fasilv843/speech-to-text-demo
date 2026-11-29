import type {
  LiveSendRealtimeInputParameters,
  LiveServerMessage,
} from '@google/genai';

export interface TranscriptionHandlers {
  onInterim(text: string): void;
  onFinal(text: string, languageCode?: string): void;
  onError(message: string): void;
}

export interface TranscriptionStream {
  sendAudio(base64Pcm: string): void;
  // Ends the audio and resolves once the last transcript has arrived (or a time cap is hit).
  finish(): Promise<void>;
  close(): void;
}

// The part of the Gemini Live session this stream uses (keeps it testable with a fake).
export interface LiveSessionLike {
  sendRealtimeInput(params: LiveSendRealtimeInputParameters): void;
  close(): void;
}

export interface FinishTiming {
  quietMs: number; // finish after this long without new transcription
  maxWaitMs: number; // never wait longer than this
}

const AUDIO_MIME_TYPE = 'audio/pcm;rate=16000';
const DEFAULT_TIMING: FinishTiming = { quietMs: 1000, maxWaitMs: 5000 };

export class LiveTranscriptionStream implements TranscriptionStream {
  private session?: LiveSessionLike;
  private closed = false;
  private finishing?: {
    resolve: () => void;
    quietTimer?: NodeJS.Timeout;
    capTimer: NodeJS.Timeout;
  };

  constructor(
    private readonly handlers: TranscriptionHandlers,
    private readonly timing: FinishTiming = DEFAULT_TIMING,
  ) {}

  attach(session: LiveSessionLike): void {
    this.session = session;
  }

  sendAudio(base64Pcm: string): void {
    if (this.closed || this.finishing || !this.session) {
      return;
    }
    this.session.sendRealtimeInput({
      audio: { data: base64Pcm, mimeType: AUDIO_MIME_TYPE },
    });
  }

  finish(): Promise<void> {
    if (this.closed || !this.session) {
      return Promise.resolve();
    }
    // Asks the model to finalize whatever it has heard so far.
    this.session.sendRealtimeInput({ audioStreamEnd: true });

    return new Promise((resolve) => {
      this.finishing = {
        resolve,
        capTimer: setTimeout(() => this.settleFinish(), this.timing.maxWaitMs),
      };
      this.restartQuietTimer();
    });
  }

  close(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.settleFinish();
    this.session?.close();
  }

  handleMessage(message: LiveServerMessage): void {
    const content = message.serverContent;
    if (!content) {
      return;
    }

    const interim = content.interimInputTranscription?.text;
    if (interim) {
      this.handlers.onInterim(interim);
    }

    const final = content.inputTranscription;
    if (final?.text) {
      this.handlers.onFinal(final.text, final.languageCode);
    }

    if (this.finishing && (interim || final?.text)) {
      this.restartQuietTimer();
    }
  }

  handleError(message: string): void {
    if (!this.closed) {
      this.handlers.onError(message);
      this.close();
    }
  }

  handleClose(reason: string): void {
    if (this.closed) {
      return;
    }
    // A close while we are waiting for the final transcript is expected; otherwise report it.
    if (!this.finishing) {
      this.handlers.onError(reason || 'Transcription session closed');
    }
    this.closed = true;
    this.settleFinish();
  }

  private restartQuietTimer(): void {
    if (!this.finishing) {
      return;
    }
    clearTimeout(this.finishing.quietTimer);
    this.finishing.quietTimer = setTimeout(
      () => this.settleFinish(),
      this.timing.quietMs,
    );
  }

  private settleFinish(): void {
    if (!this.finishing) {
      return;
    }
    const { resolve, quietTimer, capTimer } = this.finishing;
    clearTimeout(quietTimer);
    clearTimeout(capTimer);
    this.finishing = undefined;
    resolve();
  }
}
