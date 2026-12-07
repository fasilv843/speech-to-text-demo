import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { Message } from '../messages/message.entity.js';

// The microphone audio of one recording (start -> stop on /ws/transcribe), saved as WAV.
// It is saved before the message exists, so message_id starts as null and is set when the
// message is sent. A message built from several recordings has several rows.
// Rows still unlinked after an hour are deleted (see VoiceRecordingsService).
@Entity({ name: 'voice_recordings' })
@Check('voice_recordings_duration_ms_check', `"duration_ms" >= 0`)
@Index('voice_recordings_message_id_idx', ['messageId'])
@Index('voice_recordings_unlinked_created_at_idx', ['createdAt'], {
  where: '"message_id" IS NULL',
})
export class VoiceRecording {
  @PrimaryColumn({
    type: 'uuid',
    default: () => 'uuidv7()',
    primaryKeyConstraintName: 'voice_recordings_pkey',
  })
  id: string;

  @Column({ name: 'message_id', type: 'uuid', nullable: true })
  messageId: string | null;

  // Deleting a message (or its chat) deletes its recordings.
  @ManyToOne(() => Message, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({
    name: 'message_id',
    foreignKeyConstraintName: 'voice_recordings_message_id_fkey',
  })
  message?: Message | null;

  @Column({ name: 'mime_type', type: 'text' })
  mimeType: string;

  @Column({ name: 'sample_rate', type: 'integer' })
  sampleRate: number;

  // Worked out from the audio size, not reported by the client.
  @Column({ name: 'duration_ms', type: 'integer' })
  durationMs: number;

  @Column({ type: 'bytea' })
  audio: Buffer;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
