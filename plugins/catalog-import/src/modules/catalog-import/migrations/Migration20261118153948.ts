import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261118153948 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "catalog_import_file" drop constraint if exists "catalog_import_file_catalog_import_id_unique";`);
    this.addSql(`alter table if exists "catalog_import" drop constraint if exists "catalog_import_status_unique";`);
    this.addSql(`create table if not exists "catalog_import" ("id" text not null, "platform" text check ("platform" in ('shopify', 'woocommerce', 'bigcommerce', 'magento', 'wix', 'waylo')) not null, "filename" text not null, "status" text check ("status" in ('mapping', 'previewed', 'running', 'completed', 'canceled', 'failed')) not null, "columns" jsonb not null, "mapping" jsonb not null, "missing_fields" jsonb not null, "currency_code" text not null, "stock_location_id" text null, "sales_channel_id" text not null, "counts" jsonb not null, "confirmed_at" timestamptz null, "progressed_at" timestamptz null, "finished_at" timestamptz null, "last_error" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_deleted_at" ON "catalog_import" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_catalog_import_status_unique" ON "catalog_import" ("status") WHERE status = 'running' AND deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_platform_created_at" ON "catalog_import" ("platform", "created_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "catalog_import_file" ("id" text not null, "content" text not null, "catalog_import_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_file_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_catalog_import_file_catalog_import_id_unique" ON "catalog_import_file" ("catalog_import_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_file_deleted_at" ON "catalog_import_file" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "catalog_import_product" ("id" text not null, "position" integer not null, "rows" jsonb not null, "handle" text null, "title" text null, "skus" jsonb not null, "variant_count" integer not null, "price_range" jsonb null, "image_count" integer not null, "categories" jsonb not null, "action" text check ("action" in ('create', 'update', 'skip', 'error')) not null, "outcome" text check ("outcome" in ('pending', 'created', 'updated', 'skipped', 'failed')) not null default 'pending', "reason" text null, "product_id" text null, "warnings" jsonb not null, "data" jsonb null, "catalog_import_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "catalog_import_product_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_product_catalog_import_id" ON "catalog_import_product" ("catalog_import_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_product_deleted_at" ON "catalog_import_product" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_product_catalog_import_id_position" ON "catalog_import_product" ("catalog_import_id", "position") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_catalog_import_product_catalog_import_id_outcome" ON "catalog_import_product" ("catalog_import_id", "outcome") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "catalog_import_file" add constraint "catalog_import_file_catalog_import_id_foreign" foreign key ("catalog_import_id") references "catalog_import" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "catalog_import_product" add constraint "catalog_import_product_catalog_import_id_foreign" foreign key ("catalog_import_id") references "catalog_import" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "catalog_import_file" drop constraint if exists "catalog_import_file_catalog_import_id_foreign";`);

    this.addSql(`alter table if exists "catalog_import_product" drop constraint if exists "catalog_import_product_catalog_import_id_foreign";`);

    this.addSql(`drop table if exists "catalog_import" cascade;`);

    this.addSql(`drop table if exists "catalog_import_file" cascade;`);

    this.addSql(`drop table if exists "catalog_import_product" cascade;`);
  }

}
