import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261203124402 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "product_attribute_value" drop constraint if exists "product_attribute_value_product_id_attribute_id_unique";`);
    this.addSql(`alter table if exists "product_attribute_option" drop constraint if exists "product_attribute_option_attribute_id_value_unique";`);
    this.addSql(`alter table if exists "product_attribute" drop constraint if exists "product_attribute_handle_unique";`);
    this.addSql(`create table if not exists "product_attribute" ("id" text not null, "handle" text not null, "label" text not null, "type" text check ("type" in ('text', 'number', 'boolean', 'select', 'multi_select')) not null, "unit" text null, "is_filterable" boolean not null default false, "is_visible" boolean not null default true, "rank" integer not null default 0, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_attribute_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_deleted_at" ON "product_attribute" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_attribute_handle_unique" ON "product_attribute" ("handle") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_attribute_option" ("id" text not null, "value" text not null, "rank" integer not null default 0, "attribute_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_attribute_option_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_option_attribute_id" ON "product_attribute_option" ("attribute_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_option_deleted_at" ON "product_attribute_option" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_attribute_option_attribute_id_value_unique" ON "product_attribute_option" ("attribute_id", "value") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "product_attribute_value" ("id" text not null, "product_id" text not null, "text_value" text null, "number_value" numeric null, "boolean_value" boolean null, "option_ids" text[] null, "attribute_id" text not null, "raw_number_value" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "product_attribute_value_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_value_attribute_id" ON "product_attribute_value" ("attribute_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_value_deleted_at" ON "product_attribute_value" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_product_attribute_value_product_id_attribute_id_unique" ON "product_attribute_value" ("product_id", "attribute_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_product_attribute_value_product_id" ON "product_attribute_value" ("product_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "product_attribute_option" add constraint "product_attribute_option_attribute_id_foreign" foreign key ("attribute_id") references "product_attribute" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "product_attribute_value" add constraint "product_attribute_value_attribute_id_foreign" foreign key ("attribute_id") references "product_attribute" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "product_attribute_option" drop constraint if exists "product_attribute_option_attribute_id_foreign";`);

    this.addSql(`alter table if exists "product_attribute_value" drop constraint if exists "product_attribute_value_attribute_id_foreign";`);

    this.addSql(`drop table if exists "product_attribute" cascade;`);

    this.addSql(`drop table if exists "product_attribute_option" cascade;`);

    this.addSql(`drop table if exists "product_attribute_value" cascade;`);
  }

}
