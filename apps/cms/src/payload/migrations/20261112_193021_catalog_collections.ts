import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_catalog_products_status" AS ENUM('draft', 'proposed', 'published', 'rejected');
  CREATE TABLE "payload"."catalog_products_options_values" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_options_values_locales" (
  	"value" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_options" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_options_locales" (
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_variants" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL,
  	"sku" varchar
  );
  
  CREATE TABLE "payload"."catalog_products_variants_locales" (
  	"title" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_highlights" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_highlights_locales" (
  	"text" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_gallery" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL,
  	"medusa_updated_at" timestamp(3) with time zone NOT NULL,
  	"synced_at" timestamp(3) with time zone,
  	"archived" boolean DEFAULT false NOT NULL,
  	"archived_at" timestamp(3) with time zone,
  	"handle" varchar NOT NULL,
  	"status" "payload"."enum_catalog_products_status" NOT NULL,
  	"collection_id" integer,
  	"seo_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_locales" (
  	"title" varchar NOT NULL,
  	"subtitle" varchar,
  	"description" varchar,
  	"content" jsonb,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_products_texts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"text" varchar
  );
  
  CREATE TABLE "payload"."catalog_products_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"catalog_categories_id" integer
  );
  
  CREATE TABLE "payload"."catalog_categories" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL,
  	"medusa_updated_at" timestamp(3) with time zone NOT NULL,
  	"synced_at" timestamp(3) with time zone,
  	"archived" boolean DEFAULT false NOT NULL,
  	"archived_at" timestamp(3) with time zone,
  	"handle" varchar NOT NULL,
  	"parent_id" integer,
  	"rank" numeric,
  	"is_active" boolean DEFAULT true NOT NULL,
  	"is_internal" boolean DEFAULT false NOT NULL,
  	"image_id" integer,
  	"seo_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_categories_locales" (
  	"name" varchar NOT NULL,
  	"description" varchar,
  	"content" jsonb,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_collections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"medusa_id" varchar NOT NULL,
  	"medusa_updated_at" timestamp(3) with time zone NOT NULL,
  	"synced_at" timestamp(3) with time zone,
  	"archived" boolean DEFAULT false NOT NULL,
  	"archived_at" timestamp(3) with time zone,
  	"handle" varchar NOT NULL,
  	"image_id" integer,
  	"seo_image_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload"."catalog_collections_locales" (
  	"title" varchar NOT NULL,
  	"content" jsonb,
  	"seo_title" varchar,
  	"seo_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "payload"."_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "catalog_products_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "catalog_categories_id" integer;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD COLUMN "catalog_collections_id" integer;
  ALTER TABLE "payload"."catalog_products_options_values" ADD CONSTRAINT "catalog_products_options_values_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_options_values_locales" ADD CONSTRAINT "catalog_products_options_values_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products_options_values"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_options" ADD CONSTRAINT "catalog_products_options_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_options_locales" ADD CONSTRAINT "catalog_products_options_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products_options"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_variants" ADD CONSTRAINT "catalog_products_variants_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_variants_locales" ADD CONSTRAINT "catalog_products_variants_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products_variants"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_highlights" ADD CONSTRAINT "catalog_products_highlights_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_highlights_locales" ADD CONSTRAINT "catalog_products_highlights_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products_highlights"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_gallery" ADD CONSTRAINT "catalog_products_gallery_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_gallery" ADD CONSTRAINT "catalog_products_gallery_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products" ADD CONSTRAINT "catalog_products_collection_id_catalog_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "payload"."catalog_collections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products" ADD CONSTRAINT "catalog_products_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_locales" ADD CONSTRAINT "catalog_products_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_texts" ADD CONSTRAINT "catalog_products_texts_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_rels" ADD CONSTRAINT "catalog_products_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_products_rels" ADD CONSTRAINT "catalog_products_rels_catalog_categories_fk" FOREIGN KEY ("catalog_categories_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_categories" ADD CONSTRAINT "catalog_categories_parent_id_catalog_categories_id_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_categories" ADD CONSTRAINT "catalog_categories_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_categories" ADD CONSTRAINT "catalog_categories_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_categories_locales" ADD CONSTRAINT "catalog_categories_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."catalog_collections" ADD CONSTRAINT "catalog_collections_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_collections" ADD CONSTRAINT "catalog_collections_seo_image_id_media_id_fk" FOREIGN KEY ("seo_image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."catalog_collections_locales" ADD CONSTRAINT "catalog_collections_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."catalog_collections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "catalog_products_options_values_order_idx" ON "payload"."catalog_products_options_values" USING btree ("_order");
  CREATE INDEX "catalog_products_options_values_parent_id_idx" ON "payload"."catalog_products_options_values" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "catalog_products_options_values_locales_locale_parent_id_uni" ON "payload"."catalog_products_options_values_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_products_options_values_locales_parent_id_idx" ON "payload"."catalog_products_options_values_locales" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_options_order_idx" ON "payload"."catalog_products_options" USING btree ("_order");
  CREATE INDEX "catalog_products_options_parent_id_idx" ON "payload"."catalog_products_options" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "catalog_products_options_locales_locale_parent_id_unique" ON "payload"."catalog_products_options_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_products_options_locales_parent_id_idx" ON "payload"."catalog_products_options_locales" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_variants_order_idx" ON "payload"."catalog_products_variants" USING btree ("_order");
  CREATE INDEX "catalog_products_variants_parent_id_idx" ON "payload"."catalog_products_variants" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "catalog_products_variants_locales_locale_parent_id_unique" ON "payload"."catalog_products_variants_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_products_variants_locales_parent_id_idx" ON "payload"."catalog_products_variants_locales" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_highlights_order_idx" ON "payload"."catalog_products_highlights" USING btree ("_order");
  CREATE INDEX "catalog_products_highlights_parent_id_idx" ON "payload"."catalog_products_highlights" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "catalog_products_highlights_locales_locale_parent_id_unique" ON "payload"."catalog_products_highlights_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_products_highlights_locales_parent_id_idx" ON "payload"."catalog_products_highlights_locales" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_gallery_order_idx" ON "payload"."catalog_products_gallery" USING btree ("_order");
  CREATE INDEX "catalog_products_gallery_parent_id_idx" ON "payload"."catalog_products_gallery" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_gallery_image_idx" ON "payload"."catalog_products_gallery" USING btree ("image_id");
  CREATE UNIQUE INDEX "catalog_products_medusa_id_idx" ON "payload"."catalog_products" USING btree ("medusa_id");
  CREATE INDEX "catalog_products_handle_idx" ON "payload"."catalog_products" USING btree ("handle");
  CREATE INDEX "catalog_products_collection_idx" ON "payload"."catalog_products" USING btree ("collection_id");
  CREATE INDEX "catalog_products_seo_seo_image_idx" ON "payload"."catalog_products" USING btree ("seo_image_id");
  CREATE INDEX "catalog_products_updated_at_idx" ON "payload"."catalog_products" USING btree ("updated_at");
  CREATE INDEX "catalog_products_created_at_idx" ON "payload"."catalog_products" USING btree ("created_at");
  CREATE UNIQUE INDEX "catalog_products_locales_locale_parent_id_unique" ON "payload"."catalog_products_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_products_locales_parent_id_idx" ON "payload"."catalog_products_locales" USING btree ("_parent_id");
  CREATE INDEX "catalog_products_texts_order_parent" ON "payload"."catalog_products_texts" USING btree ("order","parent_id");
  CREATE INDEX "catalog_products_rels_order_idx" ON "payload"."catalog_products_rels" USING btree ("order");
  CREATE INDEX "catalog_products_rels_parent_idx" ON "payload"."catalog_products_rels" USING btree ("parent_id");
  CREATE INDEX "catalog_products_rels_path_idx" ON "payload"."catalog_products_rels" USING btree ("path");
  CREATE INDEX "catalog_products_rels_catalog_categories_id_idx" ON "payload"."catalog_products_rels" USING btree ("catalog_categories_id");
  CREATE UNIQUE INDEX "catalog_categories_medusa_id_idx" ON "payload"."catalog_categories" USING btree ("medusa_id");
  CREATE INDEX "catalog_categories_handle_idx" ON "payload"."catalog_categories" USING btree ("handle");
  CREATE INDEX "catalog_categories_parent_idx" ON "payload"."catalog_categories" USING btree ("parent_id");
  CREATE INDEX "catalog_categories_image_idx" ON "payload"."catalog_categories" USING btree ("image_id");
  CREATE INDEX "catalog_categories_seo_seo_image_idx" ON "payload"."catalog_categories" USING btree ("seo_image_id");
  CREATE INDEX "catalog_categories_updated_at_idx" ON "payload"."catalog_categories" USING btree ("updated_at");
  CREATE INDEX "catalog_categories_created_at_idx" ON "payload"."catalog_categories" USING btree ("created_at");
  CREATE UNIQUE INDEX "catalog_categories_locales_locale_parent_id_unique" ON "payload"."catalog_categories_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_categories_locales_parent_id_idx" ON "payload"."catalog_categories_locales" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "catalog_collections_medusa_id_idx" ON "payload"."catalog_collections" USING btree ("medusa_id");
  CREATE INDEX "catalog_collections_handle_idx" ON "payload"."catalog_collections" USING btree ("handle");
  CREATE INDEX "catalog_collections_image_idx" ON "payload"."catalog_collections" USING btree ("image_id");
  CREATE INDEX "catalog_collections_seo_seo_image_idx" ON "payload"."catalog_collections" USING btree ("seo_image_id");
  CREATE INDEX "catalog_collections_updated_at_idx" ON "payload"."catalog_collections" USING btree ("updated_at");
  CREATE INDEX "catalog_collections_created_at_idx" ON "payload"."catalog_collections" USING btree ("created_at");
  CREATE UNIQUE INDEX "catalog_collections_locales_locale_parent_id_unique" ON "payload"."catalog_collections_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "catalog_collections_locales_parent_id_idx" ON "payload"."catalog_collections_locales" USING btree ("_parent_id");
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_catalog_products_fk" FOREIGN KEY ("catalog_products_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_catalog_categories_fk" FOREIGN KEY ("catalog_categories_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_catalog_collections_fk" FOREIGN KEY ("catalog_collections_id") REFERENCES "payload"."catalog_collections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_catalog_products_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("catalog_products_id");
  CREATE INDEX "payload_locked_documents_rels_catalog_categories_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("catalog_categories_id");
  CREATE INDEX "payload_locked_documents_rels_catalog_collections_id_idx" ON "payload"."payload_locked_documents_rels" USING btree ("catalog_collections_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."catalog_products_options_values" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_options_values_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_options" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_options_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_variants" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_variants_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_highlights" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_highlights_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_gallery" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_texts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_products_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_categories" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_categories_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_collections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."catalog_collections_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."catalog_products_options_values" CASCADE;
  DROP TABLE "payload"."catalog_products_options_values_locales" CASCADE;
  DROP TABLE "payload"."catalog_products_options" CASCADE;
  DROP TABLE "payload"."catalog_products_options_locales" CASCADE;
  DROP TABLE "payload"."catalog_products_variants" CASCADE;
  DROP TABLE "payload"."catalog_products_variants_locales" CASCADE;
  DROP TABLE "payload"."catalog_products_highlights" CASCADE;
  DROP TABLE "payload"."catalog_products_highlights_locales" CASCADE;
  DROP TABLE "payload"."catalog_products_gallery" CASCADE;
  DROP TABLE "payload"."catalog_products" CASCADE;
  DROP TABLE "payload"."catalog_products_locales" CASCADE;
  DROP TABLE "payload"."catalog_products_texts" CASCADE;
  DROP TABLE "payload"."catalog_products_rels" CASCADE;
  DROP TABLE "payload"."catalog_categories" CASCADE;
  DROP TABLE "payload"."catalog_categories_locales" CASCADE;
  DROP TABLE "payload"."catalog_collections" CASCADE;
  DROP TABLE "payload"."catalog_collections_locales" CASCADE;
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_catalog_products_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_catalog_categories_fk";
  
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_catalog_collections_fk";
  
  DROP INDEX "payload"."payload_locked_documents_rels_catalog_products_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_catalog_categories_id_idx";
  DROP INDEX "payload"."payload_locked_documents_rels_catalog_collections_id_idx";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "catalog_products_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "catalog_categories_id";
  ALTER TABLE "payload"."payload_locked_documents_rels" DROP COLUMN "catalog_collections_id";
  DROP TYPE "payload"."enum_catalog_products_status";`)
}
