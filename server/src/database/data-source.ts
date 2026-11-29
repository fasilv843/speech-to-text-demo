import { DataSource } from 'typeorm';
import { createDatabaseOptions } from './database.options.js';

// Used only by the TypeORM CLI (npm run migration:*). The app connects through DatabaseModule.
try {
  process.loadEnvFile();
} catch {
  // No .env file: fall back to variables already set in the environment.
}

const url = process.env.DATABASE_URL;
if (!url) {
  throw new Error('DATABASE_URL is not set');
}

export default new DataSource(createDatabaseOptions(url));
