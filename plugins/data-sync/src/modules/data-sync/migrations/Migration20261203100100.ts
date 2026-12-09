import { Migration } from "@medusajs/framework/mikro-orm/migrations";

// Migration20261202120000 exists in both automation and data-sync; Medusa tracks migrations by name only, so one is skipped.
export class Migration20261203100100 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "source_reference" ("id" text not null, "entity_type" text check ("entity_type" in ('product', 'variant', 'customer_group')) not null, "source_system" text not null, "source_id" text not null, "entity_id" text not null, "content_hash" text not null, "synced_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "source_reference_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_source_reference_deleted_at" ON "source_reference" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_source_reference_entity_type_source_system_source_id_unique" ON "source_reference" ("entity_type", "source_system", "source_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_source_reference_entity_type_entity_id" ON "source_reference" ("entity_type", "entity_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {}

}
