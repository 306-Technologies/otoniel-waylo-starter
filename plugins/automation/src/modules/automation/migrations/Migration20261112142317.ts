import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112142317 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_event_id" ON "automation_delivery" ("event_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop index if exists "IDX_automation_delivery_event_id";`);
  }

}
