import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112195955 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "cms_sync_item" drop constraint if exists "cms_sync_item_entity_medusa_id_unique";`);
    this.addSql(`create table if not exists "cms_sync_item" ("id" text not null, "entity" text check ("entity" in ('product', 'category', 'collection')) not null, "medusa_id" text not null, "status" text check ("status" in ('pending', 'retrying', 'synced', 'failed')) not null default 'pending', "attempts" integer not null default 0, "requested_at" timestamptz not null, "next_attempt_at" timestamptz null, "last_attempt_at" timestamptz null, "last_error" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cms_sync_item_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_sync_item_deleted_at" ON "cms_sync_item" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cms_sync_item_entity_medusa_id_unique" ON "cms_sync_item" ("entity", "medusa_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_sync_item_status_next_attempt_at" ON "cms_sync_item" ("status", "next_attempt_at") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cms_sync_item" cascade;`);
  }

}
