import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  type EntityManager,
  In,
  IsNull,
  LessThan,
  Repository,
} from 'typeorm';
import { pcmFromWav, toWav, WAV_MIME_TYPE } from '../common/wav.js';
import {
  RECORDING_SAMPLE_RATE,
  type RecordingBuffer,
} from './recording-buffer.js';
import { VoiceRecording } from './voice-recording.entity.js';

// A recording that was never sent with a message is deleted after this long.
const UNLINKED_TTL_MS = 60 * 60 * 1000;
const CLEANUP_INTERVAL_MS = 10 * 60 * 1000;
const PCM_MIME_TYPE = `audio/L16;rate=${RECORDING_SAMPLE_RATE}`;

@Injectable()
export class VoiceRecordingsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(VoiceRecordingsService.name);
  private cleanupTimer?: NodeJS.Timeout;

  constructor(
    @InjectRepository(VoiceRecording)
    private readonly recordings: Repository<VoiceRecording>,
  ) {}

  onModuleInit(): void {
    void this.deleteUnlinked();
    this.cleanupTimer = setInterval(
      () => void this.deleteUnlinked(),
      CLEANUP_INTERVAL_MS,
    );
    this.cleanupTimer.unref();
  }

  onModuleDestroy(): void {
    clearInterval(this.cleanupTimer);
  }

  // Saves a finished recording, not yet linked to a message. Returns its id.
  async save(buffer: RecordingBuffer): Promise<string> {
    const saved = await this.recordings.save(
      this.recordings.create({
        messageId: null,
        mimeType: WAV_MIME_TYPE,
        sampleRate: RECORDING_SAMPLE_RATE,
        durationMs: buffer.durationMs,
        audio: toWav(buffer.toPcm(), PCM_MIME_TYPE),
      }),
    );
    return saved.id;
  }

  // Links recordings to the message they were sent with, inside the caller's transaction.
  // Ids that are unknown, already linked or already cleaned up are skipped: the message is
  // still sent, just without that audio. Returns how many were linked.
  async linkToMessage(
    manager: EntityManager,
    recordingIds: string[],
    messageId: string,
  ): Promise<number> {
    if (recordingIds.length === 0) {
      return 0;
    }
    const result = await manager.update(
      VoiceRecording,
      { id: In(recordingIds), messageId: IsNull() },
      { messageId },
    );
    const linked = result.affected ?? 0;
    if (linked < recordingIds.length) {
      this.logger.warn(
        `Linked ${linked} of ${recordingIds.length} recordings to message ${messageId}`,
      );
    }
    return linked;
  }

  // Which of these messages have audio (loads only the ids, not the audio).
  async messageIdsWithRecordings(messageIds: string[]): Promise<Set<string>> {
    if (messageIds.length === 0) {
      return new Set();
    }
    const rows = await this.recordings.find({
      select: { messageId: true },
      where: { messageId: In(messageIds) },
    });
    return new Set(rows.map((row) => row.messageId as string));
  }

  // The message's audio as one WAV, or null if it has none. Several recordings are joined in
  // the order they were made. All of them are 16 kHz PCM16 WAVs written by save().
  async getAudio(messageId: string): Promise<Buffer | null> {
    const rows = await this.recordings.find({
      where: { messageId },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    if (rows.length === 0) {
      return null;
    }
    if (rows.length === 1) {
      return rows[0].audio;
    }
    const pcm = Buffer.concat(rows.map((row) => pcmFromWav(row.audio)));
    return toWav(pcm, PCM_MIME_TYPE);
  }

  private async deleteUnlinked(): Promise<void> {
    try {
      const result = await this.recordings.delete({
        messageId: IsNull(),
        createdAt: LessThan(new Date(Date.now() - UNLINKED_TTL_MS)),
      });
      if (result.affected) {
        this.logger.log(`Deleted ${result.affected} unsent voice recordings`);
      }
    } catch (err) {
      this.logger.warn(
        `Could not delete unsent voice recordings: ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
}
