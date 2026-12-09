import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112203643 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "cms_sync_run" drop constraint if exists "cms_sync_run_status_unique";`);
    this.addSql(`drop index if exists "IDX_cms_sync_run_status";`);

    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_cms_sync_run_status_unique" ON "cms_sync_run" ("status") WHERE status = 'running' AND deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_cms_sync_run_status_unique";`);

    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_cms_sync_run_status" ON "cms_sync_run" ("status") WHERE deleted_at IS NULL;`);
  }

}
