import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'chats' })
@Index('chats_updated_at_id_idx', ['updatedAt', 'id'])
export class Chat {
  @PrimaryColumn({ type: 'uuid', default: () => 'uuidv7()' })
  id: string;

  // Null until auto-named from the first message; the user can rename it.
  @Column({ type: 'text', nullable: true })
  name: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  // Touched on every new message, so the sidebar can sort by last activity.
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
