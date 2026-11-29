import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateMessages1795940009707 implements MigrationInterface {
  name = 'CreateMessages1795940009707';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`CREATE TABLE "messages" ("id" uuid NOT NULL DEFAULT uuidv7(), "content" text NOT NULL, "message_type" text NOT NULL DEFAULT 'text', "voice_transcript" text, "voice_duration_ms" integer, "voice_language" text, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "messages_voice_duration_ms_check" CHECK ("voice_duration_ms" >= 0), CONSTRAINT "messages_voice_fields_check" CHECK (("message_type" = 'text' AND "voice_transcript" IS NULL AND "voice_duration_ms" IS NULL AND "voice_language" IS NULL)
   OR ("message_type" <> 'text' AND "voice_transcript" IS NOT NULL)), CONSTRAINT "messages_message_type_check" CHECK ("message_type" IN ('text', 'voice', 'voice_edited')), CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id"))`);
    await queryRunner.query(
      `CREATE INDEX "messages_created_at_id_idx" ON "messages"  ("created_at", "id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."messages_created_at_id_idx"`);
    await queryRunner.query(`DROP TABLE "messages"`);
  }
}
