import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261114170459 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table if not exists "sales_rep_assignment" ("id" text not null, "user_id" text not null, "company_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "sales_rep_assignment_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sales_rep_assignment_company_id" ON "sales_rep_assignment" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_sales_rep_assignment_deleted_at" ON "sales_rep_assignment" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_sales_rep_assignment_user_company" ON "sales_rep_assignment" ("user_id", "company_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "sales_rep_assignment" add constraint "sales_rep_assignment_company_id_foreign" foreign key ("company_id") references "company" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "sales_rep_assignment" cascade;`);
  }

}
