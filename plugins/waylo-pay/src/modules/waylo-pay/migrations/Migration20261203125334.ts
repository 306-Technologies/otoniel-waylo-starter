import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261203125334 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "waylo_pay_webhook_event" drop constraint if exists "waylo_pay_webhook_event_notification_id_unique";`);
    this.addSql(`create table if not exists "waylo_pay_webhook_event" ("id" text not null, "provider" text not null, "notification_id" text not null, "event_type" text not null, "transaction_id" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "waylo_pay_webhook_event_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_waylo_pay_webhook_event_deleted_at" ON "waylo_pay_webhook_event" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_waylo_pay_webhook_event_notification_id_unique" ON "waylo_pay_webhook_event" ("notification_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "waylo_pay_webhook_event" cascade;`);
  }

}
