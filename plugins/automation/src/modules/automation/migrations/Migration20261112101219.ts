import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261112101219 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "automation_delivery" drop constraint if exists "automation_delivery_action_id_event_id_unique";`);
    this.addSql(`create table if not exists "automation" ("id" text not null, "name" text not null, "description" text null, "event" text not null, "is_active" boolean not null default true, "conditions" jsonb null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "automation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_deleted_at" ON "automation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_event_is_active" ON "automation" ("event", "is_active") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "automation_action" ("id" text not null, "type" text check ("type" in ('webhook', 'email', 'slack')) not null, "config" jsonb not null, "secret" text null, "position" integer not null default 0, "automation_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "automation_action_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_action_automation_id" ON "automation_action" ("automation_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_action_deleted_at" ON "automation_action" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "automation_delivery" ("id" text not null, "automation_id" text not null, "action_id" text not null, "action_type" text check ("action_type" in ('webhook', 'email', 'slack')) not null, "event_name" text not null, "event_id" text not null, "status" text check ("status" in ('pending', 'retrying', 'delivered', 'failed')) not null default 'pending', "attempts" integer not null default 0, "is_test" boolean not null default false, "payload" jsonb not null, "next_attempt_at" timestamptz null, "last_attempt_at" timestamptz null, "response_status" integer null, "last_error" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "automation_delivery_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_deleted_at" ON "automation_delivery" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_status_next_attempt_at" ON "automation_delivery" ("status", "next_attempt_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_automation_delivery_automation_id" ON "automation_delivery" ("automation_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_automation_delivery_action_id_event_id_unique" ON "automation_delivery" ("action_id", "event_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "automation_action" add constraint "automation_action_automation_id_foreign" foreign key ("automation_id") references "automation" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "automation_action" drop constraint if exists "automation_action_automation_id_foreign";`);

    this.addSql(`drop table if exists "automation" cascade;`);

    this.addSql(`drop table if exists "automation_action" cascade;`);

    this.addSql(`drop table if exists "automation_delivery" cascade;`);
  }

}
