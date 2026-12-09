import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112201531 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "cms_sync_run" ("id" text not null, "status" text check ("status" in ('running', 'completed', 'failed')) not null default 'running', "entity" text check ("entity" in ('product', 'category', 'collection')) not null, "phase" text check ("phase" in ('records', 'sweep')) not null default 'records', "cursor" integer not null default 0, "queued" integer not null default 0, "started_at" timestamptz not null, "finished_at" timestamptz null, "last_error" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "cms_sync_run_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_sync_run_deleted_at" ON "cms_sync_run" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_sync_run_status" ON "cms_sync_run" ("status") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "cms_sync_run" cascade;`);
  }

}
