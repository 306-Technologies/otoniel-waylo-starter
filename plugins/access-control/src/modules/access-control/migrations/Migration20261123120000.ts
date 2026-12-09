import { Migration } from "@medusajs/framework/mikro-orm/migrations";

// Net terms started restricting reads. Roles that could read net terms before
// (any role that could view companies or change net terms) keep that view.
export class Migration20261123120000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`insert into "access_role_permission" ("id", "permission", "role_id") select 'acperm_' || replace(gen_random_uuid()::text, '-', ''), 'company_credit:view', r."role_id" from (select distinct p."role_id" from "access_role_permission" p where p."permission" in ('companies:view', 'company_credit:edit', 'company_credit:delete') and p."deleted_at" is null) r where not exists (select 1 from "access_role_permission" q where q."role_id" = r."role_id" and q."permission" = 'company_credit:view' and q."deleted_at" is null);`);
  }

  override async down(): Promise<void> {
  }

}
