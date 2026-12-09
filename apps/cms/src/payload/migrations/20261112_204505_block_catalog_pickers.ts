import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"catalog_products_id" integer,
  	"catalog_categories_id" integer
  );
  
  CREATE TABLE "payload"."_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"catalog_products_id" integer,
  	"catalog_categories_id" integer
  );
  
  ALTER TABLE "payload"."pages_blocks_product_rail" ADD COLUMN "collection_id" integer;
  ALTER TABLE "payload"."pages_blocks_product_rail" ADD COLUMN "category_id" integer;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD COLUMN "collection_id" integer;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD COLUMN "category_id" integer;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_catalog_products_fk" FOREIGN KEY ("catalog_products_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."pages_rels" ADD CONSTRAINT "pages_rels_catalog_categories_fk" FOREIGN KEY ("catalog_categories_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_catalog_products_fk" FOREIGN KEY ("catalog_products_id") REFERENCES "payload"."catalog_products"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_catalog_categories_fk" FOREIGN KEY ("catalog_categories_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_rels_order_idx" ON "payload"."pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "payload"."pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "payload"."pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_catalog_products_id_idx" ON "payload"."pages_rels" USING btree ("catalog_products_id");
  CREATE INDEX "pages_rels_catalog_categories_id_idx" ON "payload"."pages_rels" USING btree ("catalog_categories_id");
  CREATE INDEX "_pages_v_rels_order_idx" ON "payload"."_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "payload"."_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "payload"."_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_catalog_products_id_idx" ON "payload"."_pages_v_rels" USING btree ("catalog_products_id");
  CREATE INDEX "_pages_v_rels_catalog_categories_id_idx" ON "payload"."_pages_v_rels" USING btree ("catalog_categories_id");
  ALTER TABLE "payload"."pages_blocks_product_rail" ADD CONSTRAINT "pages_blocks_product_rail_collection_id_catalog_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "payload"."catalog_collections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_product_rail" ADD CONSTRAINT "pages_blocks_product_rail_category_id_catalog_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD CONSTRAINT "_pages_blocks_product_rail_v_collection_id_catalog_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "payload"."catalog_collections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD CONSTRAINT "_pages_blocks_product_rail_v_category_id_catalog_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "payload"."catalog_categories"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "pages_blocks_product_rail_collection_idx" ON "payload"."pages_blocks_product_rail" USING btree ("collection_id");
  CREATE INDEX "pages_blocks_product_rail_category_idx" ON "payload"."pages_blocks_product_rail" USING btree ("category_id");
  CREATE INDEX "_pages_blocks_product_rail_v_collection_idx" ON "payload"."_pages_blocks_product_rail_v" USING btree ("collection_id");
  CREATE INDEX "_pages_blocks_product_rail_v_category_idx" ON "payload"."_pages_blocks_product_rail_v" USING btree ("category_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload"."_pages_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "payload"."pages_rels" CASCADE;
  DROP TABLE "payload"."_pages_v_rels" CASCADE;
  ALTER TABLE "payload"."pages_blocks_product_rail" DROP CONSTRAINT "pages_blocks_product_rail_collection_id_catalog_collections_id_fk";
  
  ALTER TABLE "payload"."pages_blocks_product_rail" DROP CONSTRAINT "pages_blocks_product_rail_category_id_catalog_categories_id_fk";
  
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DROP CONSTRAINT "_pages_blocks_product_rail_v_collection_id_catalog_collections_id_fk";
  
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DROP CONSTRAINT "_pages_blocks_product_rail_v_category_id_catalog_categories_id_fk";
  
  DROP INDEX "payload"."pages_blocks_product_rail_collection_idx";
  DROP INDEX "payload"."pages_blocks_product_rail_category_idx";
  DROP INDEX "payload"."_pages_blocks_product_rail_v_collection_idx";
  DROP INDEX "payload"."_pages_blocks_product_rail_v_category_idx";
  ALTER TABLE "payload"."pages_blocks_product_rail" DROP COLUMN "collection_id";
  ALTER TABLE "payload"."pages_blocks_product_rail" DROP COLUMN "category_id";
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DROP COLUMN "collection_id";
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DROP COLUMN "category_id";`)
}
