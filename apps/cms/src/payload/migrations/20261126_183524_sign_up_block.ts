import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_blocks_sign_up_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_sign_up_sign_in_link_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_sign_up_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_sign_up_v_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_sign_up_v_sign_in_link_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_sign_up_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TABLE "payload"."pages_blocks_sign_up_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_sign_up_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum_pages_blocks_sign_up_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "payload"."pages_blocks_sign_up" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"quote" varchar,
  	"attribution" varchar,
  	"heading" varchar,
  	"sign_in_prompt" varchar,
  	"sign_in_link_label" varchar,
  	"sign_in_link_href" varchar,
  	"sign_in_link_appearance" "payload"."enum_pages_blocks_sign_up_sign_in_link_appearance" DEFAULT 'primary',
  	"sign_in_link_new_tab" boolean DEFAULT false,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_sign_up_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_sign_up_v_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"text" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_sign_up_v_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum__pages_blocks_sign_up_v_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_sign_up_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"quote" varchar,
  	"attribution" varchar,
  	"heading" varchar,
  	"sign_in_prompt" varchar,
  	"sign_in_link_label" varchar,
  	"sign_in_link_href" varchar,
  	"sign_in_link_appearance" "payload"."enum__pages_blocks_sign_up_v_sign_in_link_appearance" DEFAULT 'primary',
  	"sign_in_link_new_tab" boolean DEFAULT false,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_sign_up_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "payload"."pages_blocks_sign_up_benefits" ADD CONSTRAINT "pages_blocks_sign_up_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_sign_up"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_sign_up_links" ADD CONSTRAINT "pages_blocks_sign_up_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_sign_up"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_sign_up" ADD CONSTRAINT "pages_blocks_sign_up_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_sign_up" ADD CONSTRAINT "pages_blocks_sign_up_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_sign_up_v_benefits" ADD CONSTRAINT "_pages_blocks_sign_up_v_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_sign_up_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_sign_up_v_links" ADD CONSTRAINT "_pages_blocks_sign_up_v_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_sign_up_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_sign_up_v" ADD CONSTRAINT "_pages_blocks_sign_up_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_sign_up_v" ADD CONSTRAINT "_pages_blocks_sign_up_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_sign_up_benefits_order_idx" ON "payload"."pages_blocks_sign_up_benefits" USING btree ("_order");
  CREATE INDEX "pages_blocks_sign_up_benefits_parent_id_idx" ON "payload"."pages_blocks_sign_up_benefits" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_sign_up_links_order_idx" ON "payload"."pages_blocks_sign_up_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_sign_up_links_parent_id_idx" ON "payload"."pages_blocks_sign_up_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_sign_up_order_idx" ON "payload"."pages_blocks_sign_up" USING btree ("_order");
  CREATE INDEX "pages_blocks_sign_up_parent_id_idx" ON "payload"."pages_blocks_sign_up" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_sign_up_path_idx" ON "payload"."pages_blocks_sign_up" USING btree ("_path");
  CREATE INDEX "pages_blocks_sign_up_image_idx" ON "payload"."pages_blocks_sign_up" USING btree ("image_id");
  CREATE INDEX "_pages_blocks_sign_up_v_benefits_order_idx" ON "payload"."_pages_blocks_sign_up_v_benefits" USING btree ("_order");
  CREATE INDEX "_pages_blocks_sign_up_v_benefits_parent_id_idx" ON "payload"."_pages_blocks_sign_up_v_benefits" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_sign_up_v_links_order_idx" ON "payload"."_pages_blocks_sign_up_v_links" USING btree ("_order");
  CREATE INDEX "_pages_blocks_sign_up_v_links_parent_id_idx" ON "payload"."_pages_blocks_sign_up_v_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_sign_up_v_order_idx" ON "payload"."_pages_blocks_sign_up_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_sign_up_v_parent_id_idx" ON "payload"."_pages_blocks_sign_up_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_sign_up_v_path_idx" ON "payload"."_pages_blocks_sign_up_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_sign_up_v_image_idx" ON "payload"."_pages_blocks_sign_up_v" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."pages_blocks_sign_up_benefits" CASCADE;
  DROP TABLE "payload"."pages_blocks_sign_up_links" CASCADE;
  DROP TABLE "payload"."pages_blocks_sign_up" CASCADE;
  DROP TABLE "payload"."_pages_blocks_sign_up_v_benefits" CASCADE;
  DROP TABLE "payload"."_pages_blocks_sign_up_v_links" CASCADE;
  DROP TABLE "payload"."_pages_blocks_sign_up_v" CASCADE;
  DROP TYPE "payload"."enum_pages_blocks_sign_up_links_appearance";
  DROP TYPE "payload"."enum_pages_blocks_sign_up_sign_in_link_appearance";
  DROP TYPE "payload"."enum_pages_blocks_sign_up_background";
  DROP TYPE "payload"."enum__pages_blocks_sign_up_v_links_appearance";
  DROP TYPE "payload"."enum__pages_blocks_sign_up_v_sign_in_link_appearance";
  DROP TYPE "payload"."enum__pages_blocks_sign_up_v_background";`)
}
