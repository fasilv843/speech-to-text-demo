import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Chat } from '../chats/chat.entity.js';
import type { MessageRole, MessageType } from './messages.constants.js';

@Entity({ name: 'messages' })
@Check(
  'messages_message_type_check',
  `"message_type" IN ('text', 'voice', 'voice_edited')`,
)
@Check(
  'messages_voice_fields_check',
  `("message_type" = 'text' AND "voice_transcript" IS NULL AND "voice_duration_ms" IS NULL AND "voice_language" IS NULL)
   OR ("message_type" <> 'text' AND "voice_transcript" IS NOT NULL)`,
)
@Check('messages_voice_duration_ms_check', `"voice_duration_ms" >= 0`)
@Check('messages_role_check', `"role" IN ('user', 'assistant')`)
@Check(
  'messages_assistant_is_text_check',
  `"role" = 'user' OR "message_type" = 'text'`,
)
@Index('messages_chat_id_created_at_id_idx', ['chatId', 'createdAt', 'id'])
export class Message {
  // uuidv7() is built into Postgres 18: time-ordered, so inserts don't fragment the index.
  @PrimaryColumn({ type: 'uuid', default: () => 'uuidv7()' })
  id: string;

  @Column({ name: 'chat_id', type: 'uuid' })
  chatId: string;

  // Deleting a chat deletes its messages.
  @ManyToOne(() => Chat, {
    onDelete: 'CASCADE',
    nullable: false,
  })
  @JoinColumn({
    name: 'chat_id',
    foreignKeyConstraintName: 'messages_chat_id_fkey',
  })
  chat?: Chat;

  @Column({ type: 'text', default: 'user' })
  role: MessageRole;

  // The text that was sent (after any edits), or the assistant reply.
  @Column({ type: 'text' })
  content: string;

  @Column({ name: 'message_type', type: 'text', default: 'text' })
  messageType: MessageType;

  // Original speech-to-text result, never changed after creation. Null for typed messages.
  @Column({ name: 'voice_transcript', type: 'text', nullable: true })
  voiceTranscript: string | null;

  @Column({ name: 'voice_duration_ms', type: 'integer', nullable: true })
  voiceDurationMs: number | null;

  @Column({ name: 'voice_language', type: 'text', nullable: true })
  voiceLanguage: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
