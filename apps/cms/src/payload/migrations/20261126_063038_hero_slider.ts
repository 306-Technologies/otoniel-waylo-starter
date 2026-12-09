import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_blocks_hero_slider_slides_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_hero_slider_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_hero_slider_v_slides_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_hero_slider_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TABLE "payload"."pages_blocks_hero_slider_slides_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum_pages_blocks_hero_slider_slides_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "payload"."pages_blocks_hero_slider_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "payload"."pages_blocks_hero_slider" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_hero_slider_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_hero_slider_v_slides_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum__pages_blocks_hero_slider_v_slides_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_hero_slider_v_slides" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_hero_slider_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_hero_slider_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "payload"."pages_blocks_hero_slider_slides_links" ADD CONSTRAINT "pages_blocks_hero_slider_slides_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_hero_slider_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_hero_slider_slides" ADD CONSTRAINT "pages_blocks_hero_slider_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_hero_slider"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_hero_slider" ADD CONSTRAINT "pages_blocks_hero_slider_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides_links" ADD CONSTRAINT "_pages_blocks_hero_slider_v_slides_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_hero_slider_v_slides"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" ADD CONSTRAINT "_pages_blocks_hero_slider_v_slides_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v_slides" ADD CONSTRAINT "_pages_blocks_hero_slider_v_slides_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_hero_slider_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_slider_v" ADD CONSTRAINT "_pages_blocks_hero_slider_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_hero_slider_slides_links_order_idx" ON "payload"."pages_blocks_hero_slider_slides_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_slides_links_parent_id_idx" ON "payload"."pages_blocks_hero_slider_slides_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_order_idx" ON "payload"."pages_blocks_hero_slider_slides" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_slides_parent_id_idx" ON "payload"."pages_blocks_hero_slider_slides" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_slides_image_idx" ON "payload"."pages_blocks_hero_slider_slides" USING btree ("image_id");
  CREATE INDEX "pages_blocks_hero_slider_order_idx" ON "payload"."pages_blocks_hero_slider" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_slider_parent_id_idx" ON "payload"."pages_blocks_hero_slider" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_slider_path_idx" ON "payload"."pages_blocks_hero_slider" USING btree ("_path");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_links_order_idx" ON "payload"."_pages_blocks_hero_slider_v_slides_links" USING btree ("_order");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_links_parent_id_idx" ON "payload"."_pages_blocks_hero_slider_v_slides_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_order_idx" ON "payload"."_pages_blocks_hero_slider_v_slides" USING btree ("_order");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_parent_id_idx" ON "payload"."_pages_blocks_hero_slider_v_slides" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_hero_slider_v_slides_image_idx" ON "payload"."_pages_blocks_hero_slider_v_slides" USING btree ("image_id");
  CREATE INDEX "_pages_blocks_hero_slider_v_order_idx" ON "payload"."_pages_blocks_hero_slider_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_hero_slider_v_parent_id_idx" ON "payload"."_pages_blocks_hero_slider_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_hero_slider_v_path_idx" ON "payload"."_pages_blocks_hero_slider_v" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."pages_blocks_hero_slider_slides_links" CASCADE;
  DROP TABLE "payload"."pages_blocks_hero_slider_slides" CASCADE;
  DROP TABLE "payload"."pages_blocks_hero_slider" CASCADE;
  DROP TABLE "payload"."_pages_blocks_hero_slider_v_slides_links" CASCADE;
  DROP TABLE "payload"."_pages_blocks_hero_slider_v_slides" CASCADE;
  DROP TABLE "payload"."_pages_blocks_hero_slider_v" CASCADE;
  DROP TYPE "payload"."enum_pages_blocks_hero_slider_slides_links_appearance";
  DROP TYPE "payload"."enum_pages_blocks_hero_slider_background";
  DROP TYPE "payload"."enum__pages_blocks_hero_slider_v_slides_links_appearance";
  DROP TYPE "payload"."enum__pages_blocks_hero_slider_v_background";`)
}
