import { MigrationInterface, QueryRunner } from 'typeorm';

// Cache for text-to-speech audio: one row per message, removed with the message.
export class AddMessageSpeech1795970000000 implements MigrationInterface {
  name = 'AddMessageSpeech1795970000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "message_speech" ("message_id" uuid NOT NULL, "content" text NOT NULL, "mime_type" text NOT NULL, "audio" bytea NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "message_speech_pkey" PRIMARY KEY ("message_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "message_speech" ADD CONSTRAINT "message_speech_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "message_speech"`);
  }
}
