import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261120154927 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "company_credit" add column if not exists "credit_limit" numeric null, add column if not exists "currency_code" text null, add column if not exists "raw_credit_limit" jsonb null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "company_credit" drop column if exists "credit_limit", drop column if exists "currency_code", drop column if exists "raw_credit_limit";`);
  }

}
