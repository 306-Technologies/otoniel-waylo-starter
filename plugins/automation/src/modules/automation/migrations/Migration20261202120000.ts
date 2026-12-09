import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261202120000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "automation_delivery_attempt" ("id" text not null, "delivery_id" text not null, "attempt" integer not null, "ok" boolean not null, "response_status" integer null, "error" text null, "attempted_at" timestamptz not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "automation_delivery_attempt_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_attempt_deleted_at" ON "automation_delivery_attempt" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_attempt_delivery_id" ON "automation_delivery_attempt" ("delivery_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "automation" add column if not exists "consecutive_failures" integer not null default 0, add column if not exists "paused_at" timestamptz null, add column if not exists "paused_reason" text null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "automation_delivery_attempt" cascade;`);

    this.addSql(`alter table if exists "automation" drop column if exists "consecutive_failures", drop column if exists "paused_at", drop column if exists "paused_reason";`);
  }

}
