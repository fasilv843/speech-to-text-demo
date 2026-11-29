import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
} from 'typeorm';
import { Message } from '../messages/message.entity.js';

// Cached text-to-speech audio, one row per message. Generated on the first "read aloud"
// and reused afterwards, so each message uses at most one Gemini TTS request.
@Entity({ name: 'message_speech' })
export class MessageSpeech {
  @PrimaryColumn({ name: 'message_id', type: 'uuid' })
  messageId: string;

  // Deleting a message (or its chat) deletes its audio.
  @OneToOne(() => Message, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'message_id',
    foreignKeyConstraintName: 'message_speech_message_id_fkey',
  })
  message?: Message;

  // The text that was spoken. If the message was edited since, the audio is regenerated.
  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'mime_type', type: 'text' })
  mimeType: string;

  @Column({ type: 'bytea' })
  audio: Buffer;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
