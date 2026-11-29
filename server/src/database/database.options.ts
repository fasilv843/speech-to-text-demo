import type { DataSourceOptions } from 'typeorm';
import { Message } from '../messages/message.entity.js';

// Shared by the Nest app (DatabaseModule) and the TypeORM CLI (data-source.ts).
export function createDatabaseOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: [Message],
    migrations: [`${import.meta.dirname}/migrations/*.js`],
    synchronize: false, // schema changes only through migrations
  };
}
