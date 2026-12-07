import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { createDatabaseOptions } from './database.options.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        ...createDatabaseOptions(config.getOrThrow<string>('DATABASE_URL')),
        // Apply pending migrations while connecting, before the app starts listening.
        // If one fails, its transaction is rolled back and the server does not start.
        // Only for the app: the CLI (data-source.ts) must not migrate on e.g. migration:revert.
        migrationsRun: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
