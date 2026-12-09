import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_blocks_quick_order_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TYPE "payload"."enum__pages_blocks_quick_order_v_background" AS ENUM('default', 'muted', 'dark', 'brand');
  CREATE TABLE "payload"."pages_blocks_quick_order" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"product_id" integer,
  	"product_handle" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum_pages_blocks_quick_order_background" DEFAULT 'default',
  	"block_name" varchar
  );
  
  CREATE TABLE "payload"."_pages_blocks_quick_order_v" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"product_id" integer,
  	"product_handle" varchar,
  	"anchor_id" varchar,
  	"background" "payload"."enum__pages_blocks_quick_order_v_background" DEFAULT 'default',
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "payload"."pages_blocks_quick_order" ADD CONSTRAINT "pages_blocks_quick_order_product_id_catalog_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "payload"."catalog_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."pages_blocks_quick_order" ADD CONSTRAINT "pages_blocks_quick_order_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_quick_order_v" ADD CONSTRAINT "_pages_blocks_quick_order_v_product_id_catalog_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "payload"."catalog_products"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload"."_pages_blocks_quick_order_v" ADD CONSTRAINT "_pages_blocks_quick_order_v_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_quick_order_order_idx" ON "payload"."pages_blocks_quick_order" USING btree ("_order");
  CREATE INDEX "pages_blocks_quick_order_parent_id_idx" ON "payload"."pages_blocks_quick_order" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_quick_order_path_idx" ON "payload"."pages_blocks_quick_order" USING btree ("_path");
  CREATE INDEX "pages_blocks_quick_order_product_idx" ON "payload"."pages_blocks_quick_order" USING btree ("product_id");
  CREATE INDEX "_pages_blocks_quick_order_v_order_idx" ON "payload"."_pages_blocks_quick_order_v" USING btree ("_order");
  CREATE INDEX "_pages_blocks_quick_order_v_parent_id_idx" ON "payload"."_pages_blocks_quick_order_v" USING btree ("_parent_id");
  CREATE INDEX "_pages_blocks_quick_order_v_path_idx" ON "payload"."_pages_blocks_quick_order_v" USING btree ("_path");
  CREATE INDEX "_pages_blocks_quick_order_v_product_idx" ON "payload"."_pages_blocks_quick_order_v" USING btree ("product_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."pages_blocks_quick_order" CASCADE;
  DROP TABLE "payload"."_pages_blocks_quick_order_v" CASCADE;
  DROP TYPE "payload"."enum_pages_blocks_quick_order_background";
  DROP TYPE "payload"."enum__pages_blocks_quick_order_v_background";`)
}
