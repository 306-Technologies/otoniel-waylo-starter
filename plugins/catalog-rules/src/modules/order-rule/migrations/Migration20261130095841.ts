import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261130095841 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "order_rule" drop constraint if exists "order_rule_variant_id_unique";`);
    this.addSql(`create table if not exists "order_rule" ("id" text not null, "variant_id" text not null, "sold_by" text check ("sold_by" in ('unit', 'case')) not null default 'unit', "min_quantity" integer not null, "increment" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "order_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_order_rule_deleted_at" ON "order_rule" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_order_rule_variant_id_unique" ON "order_rule" ("variant_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "order_rule" cascade;`);
  }

}
