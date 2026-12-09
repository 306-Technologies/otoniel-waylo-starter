import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_hero_slider_slides" ADD COLUMN "mobile_image_id" integer;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" ADD COLUMN "mobile_image_id" integer;
  ALTER TABLE "payload"."pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" ADD CONSTRAINT "_pages_blocks_hero_slider_v_slides_mobile_image_id_media_id_fk" FOREIGN KEY ("mobile_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_hero_slider_slides_mobile_image_idx" ON "payload"."pages_blocks_hero_slider_slides" USING btree ("mobile_image_id");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_mobile_image_idx" ON "payload"."_pages_blocks_hero_slider_v_slides" USING btree ("mobile_image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_hero_slider_slides" DROP CONSTRAINT "pages_blocks_hero_slider_slides_mobile_image_id_media_id_fk";
  
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" DROP CONSTRAINT "_pages_blocks_hero_slider_v_slides_mobile_image_id_media_id_fk";
  
  DROP INDEX "payload"."pages_blocks_hero_slider_slides_mobile_image_idx";
  DROP INDEX "payload"."_pages_blocks_hero_slider_v_slides_mobile_image_idx";
  ALTER TABLE "payload"."pages_blocks_hero_slider_slides" DROP COLUMN "mobile_image_id";
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" DROP COLUMN "mobile_image_id";`)
}
