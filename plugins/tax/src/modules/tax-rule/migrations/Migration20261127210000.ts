import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261127210000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "tax_rule" ("id" text not null, "tax_region_id" text not null, "name" text not null, "code" text not null, "method" text check ("method" in ('percentage', 'flat', 'per_unit', 'volume')) not null, "rate" numeric null, "amount" numeric null, "currency_code" text null, "volume_tiers" jsonb null, "applies_to" jsonb null, "priority" integer not null default 0, "raw_rate" jsonb null, "raw_amount" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "tax_rule_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tax_rule_deleted_at" ON "tax_rule" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_tax_rule_tax_region_id" ON "tax_rule" ("tax_region_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "tax_rule" cascade;`);
  }

}
