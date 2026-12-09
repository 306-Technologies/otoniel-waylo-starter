import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."theme" ADD COLUMN "logo_light_id" integer;
  ALTER TABLE "payload"."theme" ADD COLUMN "logo_dark_id" integer;
  ALTER TABLE "payload"."theme" ADD COLUMN "icon_light_id" integer;
  ALTER TABLE "payload"."theme" ADD COLUMN "icon_dark_id" integer;
  ALTER TABLE "payload"."theme" ADD CONSTRAINT "theme_logo_light_id_media_id_fk" FOREIGN KEY ("logo_light_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."theme" ADD CONSTRAINT "theme_logo_dark_id_media_id_fk" FOREIGN KEY ("logo_dark_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."theme" ADD CONSTRAINT "theme_icon_light_id_media_id_fk" FOREIGN KEY ("icon_light_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."theme" ADD CONSTRAINT "theme_icon_dark_id_media_id_fk" FOREIGN KEY ("icon_dark_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "theme_logo_logo_light_idx" ON "payload"."theme" USING btree ("logo_light_id");
  CREATE INDEX "theme_logo_logo_dark_idx" ON "payload"."theme" USING btree ("logo_dark_id");
  CREATE INDEX "theme_icon_icon_light_idx" ON "payload"."theme" USING btree ("icon_light_id");
  CREATE INDEX "theme_icon_icon_dark_idx" ON "payload"."theme" USING btree ("icon_dark_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."theme" DROP CONSTRAINT "theme_logo_light_id_media_id_fk";
  
  ALTER TABLE "payload"."theme" DROP CONSTRAINT "theme_logo_dark_id_media_id_fk";
  
  ALTER TABLE "payload"."theme" DROP CONSTRAINT "theme_icon_light_id_media_id_fk";
  
  ALTER TABLE "payload"."theme" DROP CONSTRAINT "theme_icon_dark_id_media_id_fk";
  
  DROP INDEX "payload"."theme_logo_logo_light_idx";
  DROP INDEX "payload"."theme_logo_logo_dark_idx";
  DROP INDEX "payload"."theme_icon_icon_light_idx";
  DROP INDEX "payload"."theme_icon_icon_dark_idx";
  ALTER TABLE "payload"."theme" DROP COLUMN "logo_light_id";
  ALTER TABLE "payload"."theme" DROP COLUMN "logo_dark_id";
  ALTER TABLE "payload"."theme" DROP COLUMN "icon_light_id";
  ALTER TABLE "payload"."theme" DROP COLUMN "icon_dark_id";`)
}
