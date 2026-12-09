import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202123548 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "variant_measure" drop constraint if exists "variant_measure_variant_id_unique";`);
    this.addSql(`create table if not exists "variant_measure" ("id" text not null, "variant_id" text not null, "net_weight" numeric null, "net_volume" numeric null, "raw_net_weight" jsonb null, "raw_net_volume" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "variant_measure_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_variant_measure_deleted_at" ON "variant_measure" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_variant_measure_variant_id_unique" ON "variant_measure" ("variant_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "tax_rule" drop constraint if exists "tax_rule_method_check";`);

    this.addSql(`alter table if exists "tax_rule" add column if not exists "measure" text check ("measure" in ('weight', 'volume')) null, add column if not exists "measure_quantity" integer null;`);
    this.addSql(`alter table if exists "tax_rule" add constraint "tax_rule_method_check" check("method" in ('percentage', 'flat', 'per_unit', 'volume', 'per_measure'));`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "variant_measure" cascade;`);

    this.addSql(`alter table if exists "tax_rule" drop constraint if exists "tax_rule_method_check";`);

    this.addSql(`alter table if exists "tax_rule" drop column if exists "measure", drop column if exists "measure_quantity";`);

    this.addSql(`alter table if exists "tax_rule" add constraint "tax_rule_method_check" check("method" in ('percentage', 'flat', 'per_unit', 'volume'));`);
  }

}
