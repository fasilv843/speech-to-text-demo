import { MigrationInterface, QueryRunner } from 'typeorm';

// The user's microphone audio, saved when a recording stops and linked to the message it is
// sent with. Unlinked rows (never sent) are cleaned up by the app after an hour.
export class AddVoiceRecordings1796600000000 implements MigrationInterface {
  name = 'AddVoiceRecordings1796600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "voice_recordings" ("id" uuid NOT NULL DEFAULT uuidv7(), "message_id" uuid, "mime_type" text NOT NULL, "sample_rate" integer NOT NULL, "duration_ms" integer NOT NULL, "audio" bytea NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "voice_recordings_duration_ms_check" CHECK ("duration_ms" >= 0), CONSTRAINT "voice_recordings_pkey" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "voice_recordings_message_id_idx" ON "voice_recordings" ("message_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "voice_recordings_unlinked_created_at_idx" ON "voice_recordings" ("created_at") WHERE "message_id" IS NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "voice_recordings" ADD CONSTRAINT "voice_recordings_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "voice_recordings"`);
  }
}
