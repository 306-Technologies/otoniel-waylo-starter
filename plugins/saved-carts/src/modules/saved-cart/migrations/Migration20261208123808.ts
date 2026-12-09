import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261208123808 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "saved_cart" drop constraint if exists "saved_cart_cart_id_unique";`);
    this.addSql(`create table if not exists "saved_cart" ("id" text not null, "cart_id" text not null, "customer_id" text not null, "company_id" text null, "name" text not null, "shared" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "saved_cart_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_saved_cart_deleted_at" ON "saved_cart" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_saved_cart_cart_id_unique" ON "saved_cart" ("cart_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_saved_cart_customer_id" ON "saved_cart" ("customer_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_saved_cart_company_id_shared" ON "saved_cart" ("company_id", "shared") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "saved_cart" cascade;`);
  }

}
