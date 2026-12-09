import { Migration } from "@medusajs/framework/mikro-orm/migrations"

// The "catalog_import" access area is now "import". Roles keep what they were granted.
export class Migration20261201170000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `update "access_role_permission" set "permission" = 'import' || substr("permission", length('catalog_import') + 1) where "permission" like 'catalog\\_import:%';`,
    )
  }

  override async down(): Promise<void> {
    this.addSql(
      `update "access_role_permission" set "permission" = 'catalog_import' || substr("permission", length('import') + 1) where "permission" like 'import:%';`,
    )
  }
}
