import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261021175202 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company" drop constraint if exists "company_customer_group_id_unique";`);
    this.addSql(`create table if not exists "company" ("id" text not null, "name" text not null, "email" text not null, "phone" text null, "tax_id" text null, "currency_code" text not null, "status" text check ("status" in ('pending', 'active', 'suspended')) not null default 'active', "customer_group_id" text not null, "settings_override" jsonb null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "company_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_company_customer_group_id_unique" ON "company" ("customer_group_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_company_deleted_at" ON "company" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "company_address" ("id" text not null, "company_id" text not null, "type" text check ("type" in ('billing', 'shipping')) not null, "is_default" boolean not null default false, "first_name" text null, "last_name" text null, "company" text null, "address_1" text null, "address_2" text null, "city" text null, "province" text null, "postal_code" text null, "country_code" text null, "phone" text null, "metadata" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "company_address_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_company_address_company_id" ON "company_address" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_company_address_deleted_at" ON "company_address" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_company_address_one_default_per_type" ON "company_address" ("company_id", "type") WHERE is_default = true AND deleted_at IS NULL;`);

    this.addSql(`create table if not exists "employee" ("id" text not null, "customer_id" text not null, "role" text check ("role" in ('owner', 'admin', 'buyer', 'viewer')) not null, "status" text check ("status" in ('invited', 'active', 'removed')) not null default 'active', "company_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "employee_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_company_id" ON "employee" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_employee_deleted_at" ON "employee" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_employee_one_company_per_customer" ON "employee" ("customer_id") WHERE status != 'removed' AND deleted_at IS NULL;`);

    this.addSql(`alter table if exists "employee" add constraint "employee_company_id_foreign" foreign key ("company_id") references "company" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "employee" drop constraint if exists "employee_company_id_foreign";`);

    this.addSql(`drop table if exists "company" cascade;`);

    this.addSql(`drop table if exists "company_address" cascade;`);

    this.addSql(`drop table if exists "employee" cascade;`);
  }

}
