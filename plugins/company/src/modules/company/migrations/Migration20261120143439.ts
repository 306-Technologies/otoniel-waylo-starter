import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261120143439 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company_credit" drop constraint if exists "company_credit_company_id_unique";`);
    this.addSql(`create table if not exists "company_credit" ("id" text not null, "status" text check ("status" in ('active', 'on_hold')) not null default 'active', "terms_days" integer not null, "company_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "company_credit_pkey" primary key ("id"));`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_company_credit_company_id_unique" ON "company_credit" ("company_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_company_credit_deleted_at" ON "company_credit" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "company_credit" add constraint "company_credit_company_id_foreign" foreign key ("company_id") references "company" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "company_credit" cascade;`);
  }

}
