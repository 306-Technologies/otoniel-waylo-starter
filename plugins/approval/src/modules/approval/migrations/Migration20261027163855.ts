import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261027163855 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "approval_request" ("id" text not null, "cart_id" text not null, "company_id" text not null, "requested_by" text not null, "status" text check ("status" in ('pending', 'approved', 'rejected', 'invalidated', 'expired')) not null default 'pending', "reasons" text[] not null, "required_approvals" integer not null, "cart_snapshot_hash" text not null, "cart_total" numeric not null, "currency_code" text not null, "expires_at" timestamptz not null, "raw_cart_total" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "approval_request_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_approval_request_deleted_at" ON "approval_request" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_approval_request_one_open_per_cart" ON "approval_request" ("cart_id") WHERE status IN ('pending', 'approved') AND deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_approval_request_company_id_status" ON "approval_request" ("company_id", "status") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "approval_decision" ("id" text not null, "employee_id" text not null, "decision" text check ("decision" in ('approved', 'rejected')) not null, "note" text null, "approval_request_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "approval_decision_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_approval_decision_approval_request_id" ON "approval_decision" ("approval_request_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_approval_decision_deleted_at" ON "approval_decision" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_approval_decision_one_per_approver" ON "approval_decision" ("approval_request_id", "employee_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "approval_decision" add constraint "approval_decision_approval_request_id_foreign" foreign key ("approval_request_id") references "approval_request" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "approval_decision" drop constraint if exists "approval_decision_approval_request_id_foreign";`);

    this.addSql(`drop table if exists "approval_request" cascade;`);

    this.addSql(`drop table if exists "approval_decision" cascade;`);
  }

}
