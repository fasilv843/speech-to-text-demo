import type { DataSourceOptions } from 'typeorm';
import { Chat } from '../chats/chat.entity.js';
import { Message } from '../messages/message.entity.js';
import { MessageSpeech } from '../speech/message-speech.entity.js';
import { VoiceRecording } from '../transcription/voice-recording.entity.js';

// Shared by the Nest app (DatabaseModule) and the TypeORM CLI (data-source.ts).
export function createDatabaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [Chat, Message, MessageSpeech, VoiceRecording],
    migrations: [`${import.meta.dirname}/migrations/*.js`],
    synchronize: false, // schema changes only through migrations
  };
}
