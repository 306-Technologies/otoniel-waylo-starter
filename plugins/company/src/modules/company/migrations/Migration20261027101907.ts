import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261027101907 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "spending_limit" ("id" text not null, "amount" numeric not null, "currency_code" text not null, "period" text check ("period" in ('none', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly')) null, "employee_id" text not null, "raw_amount" jsonb not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "spending_limit_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_spending_limit_employee_id" ON "spending_limit" ("employee_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_spending_limit_deleted_at" ON "spending_limit" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_spending_limit_one_per_currency" ON "spending_limit" ("employee_id", "currency_code") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "spending_limit" add constraint "spending_limit_employee_id_foreign" foreign key ("employee_id") references "employee" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "spending_limit" cascade;`);
  }

}
