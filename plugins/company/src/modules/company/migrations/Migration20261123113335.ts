import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261123113335 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "net_terms_order" drop constraint if exists "net_terms_order_order_id_unique";`);
    this.addSql(`create table if not exists "net_terms_order" ("id" text not null, "order_id" text not null, "company_id" text not null, "terms_days" integer not null, "due_at" timestamptz not null, "settled_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "net_terms_order_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_net_terms_order_order_id_unique" ON "net_terms_order" ("order_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_net_terms_order_company_id" ON "net_terms_order" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_net_terms_order_deleted_at" ON "net_terms_order" ("deleted_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "net_terms_order" cascade;`);
  }

}
