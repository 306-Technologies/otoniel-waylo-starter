import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261114211109 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "sales_rep_order" drop constraint if exists "sales_rep_order_order_id_unique";`);
    this.addSql(`create table if not exists "sales_rep_order" ("id" text not null, "order_id" text not null, "user_id" text not null, "company_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "sales_rep_order_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_sales_rep_order_order_id_unique" ON "sales_rep_order" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sales_rep_order_user_id" ON "sales_rep_order" ("user_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sales_rep_order_company_id" ON "sales_rep_order" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sales_rep_order_deleted_at" ON "sales_rep_order" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "sales_rep_order" cascade;`);
  }

}
