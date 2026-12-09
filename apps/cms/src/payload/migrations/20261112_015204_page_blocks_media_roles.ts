import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_users_role" AS ENUM('admin', 'editor', 'preview');
  CREATE TYPE "payload"."enum_pages_blocks_hero_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_hero_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_product_rail_source" AS ENUM('collection', 'category', 'products');
  CREATE TYPE "payload"."enum_pages_blocks_product_rail_view_all_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_product_rail_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_category_grid_style" AS ENUM('chips', 'cards');
  CREATE TYPE "payload"."enum_pages_blocks_category_grid_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_rich_text_width" AS ENUM('narrow', 'wide');
  CREATE TYPE "payload"."enum_pages_blocks_rich_text_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_media_text_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_media_text_image_position" AS ENUM('left', 'right');
  CREATE TYPE "payload"."enum_pages_blocks_media_text_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_cta_band_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum_pages_blocks_cta_band_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_feature_grid_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum_pages_blocks_faq_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_hero_v_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_hero_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_product_rail_v_source" AS ENUM('collection', 'category', 'products');
  CREATE TYPE "payload"."enum__pages_blocks_product_rail_v_view_all_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_product_rail_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_category_grid_v_style" AS ENUM('chips', 'cards');
  CREATE TYPE "payload"."enum__pages_blocks_category_grid_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_rich_text_v_width" AS ENUM('narrow', 'wide');
  CREATE TYPE "payload"."enum__pages_blocks_rich_text_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_media_text_v_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_media_text_v_image_position" AS ENUM('left', 'right');
  CREATE TYPE "payload"."enum__pages_blocks_media_text_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_cta_band_v_links_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_cta_band_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_feature_grid_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_faq_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TABLE "payload"."pages_blocks_hero_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum_pages_blocks_hero_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "payload"."pages_blocks_hero" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_hero_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_product_rail" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"source" "payload"."enum_pages_blocks_product_rail_source" DEFAULT 'collection',
  	"collection_handle" varchar,
  	"category_handle" varchar,
  	"limit" numeric DEFAULT 4,
  	"view_all_label" varchar,
  	"view_all_href" varchar,
  	"view_all_appearance" "payload"."enum_pages_blocks_product_rail_view_all_appearance" DEFAULT 'primary',
  	"view_all_new_tab" boolean DEFAULT false,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_product_rail_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_category_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"style" "payload"."enum_pages_blocks_category_grid_style" DEFAULT 'chips',
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_category_grid_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_rich_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"content" jsonb,
  	"width" "payload"."enum_pages_blocks_rich_text_width" DEFAULT 'narrow',
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_rich_text_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_media_text_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum_pages_blocks_media_text_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "payload"."pages_blocks_media_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_position" "payload"."enum_pages_blocks_media_text_image_position" DEFAULT 'left',
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_media_text_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_cta_band_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum_pages_blocks_cta_band_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false
  );
  
  CREATE TABLE "payload"."pages_blocks_cta_band" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_cta_band_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_feature_grid_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_feature_grid" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_feature_grid_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_blocks_faq_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" jsonb
  );
  
  CREATE TABLE "payload"."pages_blocks_faq" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_faq_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."pages_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_hero_v_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum__pages_blocks_hero_v_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_hero_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" varchar,
  	"body" varchar,
  	"image_id" integer,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_hero_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_product_rail_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"source" "payload"."enum__pages_blocks_product_rail_v_source" DEFAULT 'collection',
  	"collection_handle" varchar,
  	"category_handle" varchar,
  	"limit" numeric DEFAULT 4,
  	"view_all_label" varchar,
  	"view_all_href" varchar,
  	"view_all_appearance" "payload"."enum__pages_blocks_product_rail_v_view_all_appearance" DEFAULT 'primary',
  	"view_all_new_tab" boolean DEFAULT false,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_product_rail_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_category_grid_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"style" "payload"."enum__pages_blocks_category_grid_v_style" DEFAULT 'chips',
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_category_grid_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_rich_text_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"content" jsonb,
  	"width" "payload"."enum__pages_blocks_rich_text_v_width" DEFAULT 'narrow',
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_rich_text_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_media_text_v_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum__pages_blocks_media_text_v_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_media_text_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" jsonb,
  	"image_id" integer,
  	"image_position" "payload"."enum__pages_blocks_media_text_v_image_position" DEFAULT 'left',
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_media_text_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_cta_band_v_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"href" varchar,
  	"appearance" "payload"."enum__pages_blocks_cta_band_v_links_appearance" DEFAULT 'primary',
  	"new_tab" boolean DEFAULT false,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_cta_band_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"body" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_cta_band_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_feature_grid_v_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar,
  	"body" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_feature_grid_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_feature_grid_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_faq_v_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"question" varchar,
  	"answer" jsonb,
  	"_uuid" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_faq_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_faq_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_v_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"prefix" varchar DEFAULT '',
  	"_objectkey" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumbnail_url" varchar,
  	"sizes_thumbnail_width" numeric,
  	"sizes_thumbnail_height" numeric,
  	"sizes_thumbnail_mime_type" varchar,
  	"sizes_thumbnail_filesize" numeric,
  	"sizes_thumbnail_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_hero_url" varchar,
  	"sizes_hero_width" numeric,
  	"sizes_hero_height" numeric,
  	"sizes_hero_mime_type" varchar,
  	"sizes_hero_filesize" numeric,
  	"sizes_hero_filename" varchar
  );
  
  ALTER TABLE "payload"."users" ADD COLUMN "role" "payload"."enum_users_role" DEFAULT 'editor' NOT NULL;
  -- Added by hand (ADR 0017): users created before roles existed keep full access.
  UPDATE "payload"."users" SET "role" = 'admin';
  ALTER TABLE "payload"."users" ADD COLUMN "enable_a_p_i_key" boolean;
  ALTER TABLE "payload"."users" ADD COLUMN "api_key" varchar;
  ALTER TABLE "payload"."users" ADD COLUMN "api_key_index" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "seo_title" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "seo_description" varchar;
  ALTER TABLE "payload"."pages" ADD COLUMN "seo_image_id" integer;
  ALTER TABLE "payload"."pages" ADD COLUMN "seo_no_index" boolean DEFAULT false;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_seo_title" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_seo_description" varchar;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_seo_image_id" integer;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_seo_no_index" boolean DEFAULT false;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "media_id" integer;
  ALTER TABLE "payload"."pages_blocks_hero_links" ADD CONSTRAINT "pages_blocks_hero_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_hero" ADD CONSTRAINT "pages_blocks_hero_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_hero" ADD CONSTRAINT "pages_blocks_hero_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_product_rail" ADD CONSTRAINT "pages_blocks_product_rail_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_category_grid" ADD CONSTRAINT "pages_blocks_category_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_rich_text" ADD CONSTRAINT "pages_blocks_rich_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_media_text_links" ADD CONSTRAINT "pages_blocks_media_text_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_media_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_media_text" ADD CONSTRAINT "pages_blocks_media_text_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_media_text" ADD CONSTRAINT "pages_blocks_media_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_cta_band_links" ADD CONSTRAINT "pages_blocks_cta_band_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_cta_band"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_cta_band" ADD CONSTRAINT "pages_blocks_cta_band_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_feature_grid_items" ADD CONSTRAINT "pages_blocks_feature_grid_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_feature_grid"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_feature_grid" ADD CONSTRAINT "pages_blocks_feature_grid_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_faq_items" ADD CONSTRAINT "pages_blocks_faq_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages_blocks_faq"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_faq" ADD CONSTRAINT "pages_blocks_faq_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_texts" ADD CONSTRAINT "pages_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_v_links" ADD CONSTRAINT "_pages_blocks_hero_v_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_hero_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_v" ADD CONSTRAINT "_pages_blocks_hero_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_hero_v" ADD CONSTRAINT "_pages_blocks_hero_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD CONSTRAINT "_pages_blocks_product_rail_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_category_grid_v" ADD CONSTRAINT "_pages_blocks_category_grid_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_rich_text_v" ADD CONSTRAINT "_pages_blocks_rich_text_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_media_text_v_links" ADD CONSTRAINT "_pages_blocks_media_text_v_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_media_text_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_media_text_v" ADD CONSTRAINT "_pages_blocks_media_text_v_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_media_text_v" ADD CONSTRAINT "_pages_blocks_media_text_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_cta_band_v_links" ADD CONSTRAINT "_pages_blocks_cta_band_v_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_cta_band_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_cta_band_v" ADD CONSTRAINT "_pages_blocks_cta_band_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_feature_grid_v_items" ADD CONSTRAINT "_pages_blocks_feature_grid_v_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_feature_grid_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_feature_grid_v" ADD CONSTRAINT "_pages_blocks_feature_grid_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_faq_v_items" ADD CONSTRAINT "_pages_blocks_faq_v_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_blocks_faq_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD CONSTRAINT "_pages_blocks_faq_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_texts" ADD CONSTRAINT "_pages_v_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_hero_links_order_idx" ON "payload"."pages_blocks_hero_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_links_parent_id_idx" ON "payload"."pages_blocks_hero_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_order_idx" ON "payload"."pages_blocks_hero" USING btree ("_order");
  CREATE INDEX "pages_blocks_hero_parent_id_idx" ON "payload"."pages_blocks_hero" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_hero_path_idx" ON "payload"."pages_blocks_hero" USING btree ("_path");
  CREATE INDEX "pages_blocks_hero_image_idx" ON "payload"."pages_blocks_hero" USING btree ("image_id");
  CREATE INDEX "pages_blocks_product_rail_order_idx" ON "payload"."pages_blocks_product_rail" USING btree ("_order");
  CREATE INDEX "pages_blocks_product_rail_parent_id_idx" ON "payload"."pages_blocks_product_rail" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_product_rail_path_idx" ON "payload"."pages_blocks_product_rail" USING btree ("_path");
  CREATE INDEX "pages_blocks_category_grid_order_idx" ON "payload"."pages_blocks_category_grid" USING btree ("_order");
  CREATE INDEX "pages_blocks_category_grid_parent_id_idx" ON "payload"."pages_blocks_category_grid" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_category_grid_path_idx" ON "payload"."pages_blocks_category_grid" USING btree ("_path");
  CREATE INDEX "pages_blocks_rich_text_order_idx" ON "payload"."pages_blocks_rich_text" USING btree ("_order");
  CREATE INDEX "pages_blocks_rich_text_parent_id_idx" ON "payload"."pages_blocks_rich_text" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_rich_text_path_idx" ON "payload"."pages_blocks_rich_text" USING btree ("_path");
  CREATE INDEX "pages_blocks_media_text_links_order_idx" ON "payload"."pages_blocks_media_text_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_media_text_links_parent_id_idx" ON "payload"."pages_blocks_media_text_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_media_text_order_idx" ON "payload"."pages_blocks_media_text" USING btree ("_order");
  CREATE INDEX "pages_blocks_media_text_parent_id_idx" ON "payload"."pages_blocks_media_text" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_media_text_path_idx" ON "payload"."pages_blocks_media_text" USING btree ("_path");
  CREATE INDEX "pages_blocks_media_text_image_idx" ON "payload"."pages_blocks_media_text" USING btree ("image_id");
  CREATE INDEX "pages_blocks_cta_band_links_order_idx" ON "payload"."pages_blocks_cta_band_links" USING btree ("_order");
  CREATE INDEX "pages_blocks_cta_band_links_parent_id_idx" ON "payload"."pages_blocks_cta_band_links" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cta_band_order_idx" ON "payload"."pages_blocks_cta_band" USING btree ("_order");
  CREATE INDEX "pages_blocks_cta_band_parent_id_idx" ON "payload"."pages_blocks_cta_band" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_cta_band_path_idx" ON "payload"."pages_blocks_cta_band" USING btree ("_path");
  CREATE INDEX "pages_blocks_feature_grid_items_order_idx" ON "payload"."pages_blocks_feature_grid_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_feature_grid_items_parent_id_idx" ON "payload"."pages_blocks_feature_grid_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_feature_grid_order_idx" ON "payload"."pages_blocks_feature_grid" USING btree ("_order");
  CREATE INDEX "pages_blocks_feature_grid_parent_id_idx" ON "payload"."pages_blocks_feature_grid" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_feature_grid_path_idx" ON "payload"."pages_blocks_feature_grid" USING btree ("_path");
  CREATE INDEX "pages_blocks_faq_items_order_idx" ON "payload"."pages_blocks_faq_items" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_items_parent_id_idx" ON "payload"."pages_blocks_faq_items" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_order_idx" ON "payload"."pages_blocks_faq" USING btree ("_order");
  CREATE INDEX "pages_blocks_faq_parent_id_idx" ON "payload"."pages_blocks_faq" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_faq_path_idx" ON "payload"."pages_blocks_faq" USING btree ("_path");
  CREATE INDEX "pages_texts_order_parent" ON "payload"."pages_texts" USING btree ("order","parent_id");
  CREATE INDEX "_pages_blocks_hero_v_links_order_idx" ON "payload"."_pages_blocks_hero_v_links" USING btree ("_order");
  CREATE INDEX "_pages_blocks_hero_v_links_parent_id_idx" ON "payload"."_pages_blocks_hero_v_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_hero_v_order_idx" ON "payload"."_pages_blocks_hero_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_hero_v_parent_id_idx" ON "payload"."_pages_blocks_hero_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_hero_v_path_idx" ON "payload"."_pages_blocks_hero_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_hero_v_image_idx" ON "payload"."_pages_blocks_hero_v" USING btree ("image_id");
  CREATE INDEX "_pages_blocks_product_rail_v_order_idx" ON "payload"."_pages_blocks_product_rail_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_product_rail_v_parent_id_idx" ON "payload"."_pages_blocks_product_rail_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_product_rail_v_path_idx" ON "payload"."_pages_blocks_product_rail_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_category_grid_v_order_idx" ON "payload"."_pages_blocks_category_grid_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_category_grid_v_parent_id_idx" ON "payload"."_pages_blocks_category_grid_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_category_grid_v_path_idx" ON "payload"."_pages_blocks_category_grid_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_rich_text_v_order_idx" ON "payload"."_pages_blocks_rich_text_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_rich_text_v_parent_id_idx" ON "payload"."_pages_blocks_rich_text_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_rich_text_v_path_idx" ON "payload"."_pages_blocks_rich_text_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_media_text_v_links_order_idx" ON "payload"."_pages_blocks_media_text_v_links" USING btree ("_order");
  CREATE INDEX "_pages_blocks_media_text_v_links_parent_id_idx" ON "payload"."_pages_blocks_media_text_v_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_media_text_v_order_idx" ON "payload"."_pages_blocks_media_text_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_media_text_v_parent_id_idx" ON "payload"."_pages_blocks_media_text_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_media_text_v_path_idx" ON "payload"."_pages_blocks_media_text_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_media_text_v_image_idx" ON "payload"."_pages_blocks_media_text_v" USING btree ("image_id");
  CREATE INDEX "_pages_blocks_cta_band_v_links_order_idx" ON "payload"."_pages_blocks_cta_band_v_links" USING btree ("_order");
  CREATE INDEX "_pages_blocks_cta_band_v_links_parent_id_idx" ON "payload"."_pages_blocks_cta_band_v_links" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_cta_band_v_order_idx" ON "payload"."_pages_blocks_cta_band_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_cta_band_v_parent_id_idx" ON "payload"."_pages_blocks_cta_band_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_cta_band_v_path_idx" ON "payload"."_pages_blocks_cta_band_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_feature_grid_v_items_order_idx" ON "payload"."_pages_blocks_feature_grid_v_items" USING btree ("_order");
  CREATE INDEX "_pages_blocks_feature_grid_v_items_parent_id_idx" ON "payload"."_pages_blocks_feature_grid_v_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_feature_grid_v_order_idx" ON "payload"."_pages_blocks_feature_grid_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_feature_grid_v_parent_id_idx" ON "payload"."_pages_blocks_feature_grid_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_feature_grid_v_path_idx" ON "payload"."_pages_blocks_feature_grid_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_faq_v_items_order_idx" ON "payload"."_pages_blocks_faq_v_items" USING btree ("_order");
  CREATE INDEX "_pages_blocks_faq_v_items_parent_id_idx" ON "payload"."_pages_blocks_faq_v_items" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_faq_v_order_idx" ON "payload"."_pages_blocks_faq_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_faq_v_parent_id_idx" ON "payload"."_pages_blocks_faq_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_faq_v_path_idx" ON "payload"."_pages_blocks_faq_v" USING btree ("_path");
  CREATE INDEX "_pages_v_texts_order_parent" ON "payload"."_pages_v_texts" USING btree ("order","parent_id");
  CREATE INDEX "media_updated_at_idx" ON "payload"."media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "payload"."media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "payload"."media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "payload"."media" USING btree ("sizes_thumbnail_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "payload"."media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_hero_sizes_hero_filename_idx" ON "payload"."media" USING btree ("sizes_hero_filename");
  ALTER TABLE "payload"."pages" ADD CONSTRAINT "pages_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v" ADD CONSTRAINT "_pages_v_version_seo_image_id_media_id_fk" FOREIGN KEY ("version_seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "payload"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_seo_seo_image_idx" ON "payload"."pages" USING btree ("seo_image_id");
  CREATE INDEX "_pages_v_version_seo_version_seo_image_idx" ON "payload"."_pages_v" USING btree ("version_seo_image_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("media_id");
  ALTER TABLE "payload"."pages" DROP COLUMN "content";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_content";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_hero_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_hero" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_product_rail" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_category_grid" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_rich_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_media_text_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_media_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_cta_band_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_cta_band" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_feature_grid_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_feature_grid" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_faq_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_blocks_faq" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."pages_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_hero_v_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_hero_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_category_grid_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_rich_text_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_media_text_v_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_media_text_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_cta_band_v_links" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_cta_band_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_feature_grid_v_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_feature_grid_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_faq_v_items" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_blocks_faq_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."media" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."pages_blocks_hero_links" CASCADE;
  DROP TABLE "payload"."pages_blocks_hero" CASCADE;
  DROP TABLE "payload"."pages_blocks_product_rail" CASCADE;
  DROP TABLE "payload"."pages_blocks_category_grid" CASCADE;
  DROP TABLE "payload"."pages_blocks_rich_text" CASCADE;
  DROP TABLE "payload"."pages_blocks_media_text_links" CASCADE;
  DROP TABLE "payload"."pages_blocks_media_text" CASCADE;
  DROP TABLE "payload"."pages_blocks_cta_band_links" CASCADE;
  DROP TABLE "payload"."pages_blocks_cta_band" CASCADE;
  DROP TABLE "payload"."pages_blocks_feature_grid_items" CASCADE;
  DROP TABLE "payload"."pages_blocks_feature_grid" CASCADE;
  DROP TABLE "payload"."pages_blocks_faq_items" CASCADE;
  DROP TABLE "payload"."pages_blocks_faq" CASCADE;
  DROP TABLE "payload"."pages_texts" CASCADE;
  DROP TABLE "payload"."_pages_blocks_hero_v_links" CASCADE;
  DROP TABLE "payload"."_pages_blocks_hero_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_product_rail_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_category_grid_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_rich_text_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_media_text_v_links" CASCADE;
  DROP TABLE "payload"."_pages_blocks_media_text_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_cta_band_v_links" CASCADE;
  DROP TABLE "payload"."_pages_blocks_cta_band_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_feature_grid_v_items" CASCADE;
  DROP TABLE "payload"."_pages_blocks_feature_grid_v" CASCADE;
  DROP TABLE "payload"."_pages_blocks_faq_v_items" CASCADE;
  DROP TABLE "payload"."_pages_blocks_faq_v" CASCADE;
  DROP TABLE "payload"."_pages_v_texts" CASCADE;
  DROP TABLE "payload"."media" CASCADE;
  ALTER TABLE "payload"."pages" DROP CONSTRAINT "pages_seo_image_id_media_id_fk";
  
  ALTER TABLE "payload"."_pages_v" DROP CONSTRAINT "_pages_v_version_seo_image_id_media_id_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_media_fk";
  
  DROP INDEX "payload"."pages_seo_seo_image_idx";
  DROP INDEX "payload"."_pages_v_version_seo_version_seo_image_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_media_id_idx";
  ALTER TABLE "payload"."pages" ADD COLUMN "content" jsonb;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "version_content" jsonb;
  ALTER TABLE "payload"."users" DROP COLUMN "role";
  ALTER TABLE "payload"."users" DROP COLUMN "enable_a_p_i_key";
  ALTER TABLE "payload"."users" DROP COLUMN "api_key";
  ALTER TABLE "payload"."users" DROP COLUMN "api_key_index";
  ALTER TABLE "payload"."pages" DROP COLUMN "seo_title";
  ALTER TABLE "payload"."pages" DROP COLUMN "seo_description";
  ALTER TABLE "payload"."pages" DROP COLUMN "seo_image_id";
  ALTER TABLE "payload"."pages" DROP COLUMN "seo_no_index";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_seo_title";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_seo_description";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_seo_image_id";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "version_seo_no_index";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "media_id";
  DROP TYPE "payload"."enum_users_role";
  DROP TYPE "payload"."enum_pages_blocks_hero_links_appearance";
  DROP TYPE "payload"."enum_pages_blocks_hero_background";
  DROP TYPE "payload"."enum_pages_blocks_product_rail_source";
  DROP TYPE "payload"."enum_pages_blocks_product_rail_view_all_appearance";
  DROP TYPE "payload"."enum_pages_blocks_product_rail_background";
  DROP TYPE "payload"."enum_pages_blocks_category_grid_style";
  DROP TYPE "payload"."enum_pages_blocks_category_grid_background";
  DROP TYPE "payload"."enum_pages_blocks_rich_text_width";
  DROP TYPE "payload"."enum_pages_blocks_rich_text_background";
  DROP TYPE "payload"."enum_pages_blocks_media_text_links_appearance";
  DROP TYPE "payload"."enum_pages_blocks_media_text_image_position";
  DROP TYPE "payload"."enum_pages_blocks_media_text_background";
  DROP TYPE "payload"."enum_pages_blocks_cta_band_links_appearance";
  DROP TYPE "payload"."enum_pages_blocks_cta_band_background";
  DROP TYPE "payload"."enum_pages_blocks_feature_grid_background";
  DROP TYPE "payload"."enum_pages_blocks_faq_background";
  DROP TYPE "payload"."enum__pages_blocks_hero_v_links_appearance";
  DROP TYPE "payload"."enum__pages_blocks_hero_v_background";
  DROP TYPE "payload"."enum__pages_blocks_product_rail_v_source";
  DROP TYPE "payload"."enum__pages_blocks_product_rail_v_view_all_appearance";
  DROP TYPE "payload"."enum__pages_blocks_product_rail_v_background";
  DROP TYPE "payload"."enum__pages_blocks_category_grid_v_style";
  DROP TYPE "payload"."enum__pages_blocks_category_grid_v_background";
  DROP TYPE "payload"."enum__pages_blocks_rich_text_v_width";
  DROP TYPE "payload"."enum__pages_blocks_rich_text_v_background";
  DROP TYPE "payload"."enum__pages_blocks_media_text_v_links_appearance";
  DROP TYPE "payload"."enum__pages_blocks_media_text_v_image_position";
  DROP TYPE "payload"."enum__pages_blocks_media_text_v_background";
  DROP TYPE "payload"."enum__pages_blocks_cta_band_v_links_appearance";
  DROP TYPE "payload"."enum__pages_blocks_cta_band_v_background";
  DROP TYPE "payload"."enum__pages_blocks_feature_grid_v_background";
  DROP TYPE "payload"."enum__pages_blocks_faq_v_background";`)
}
