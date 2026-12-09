import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261119101834 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "catalog_import" drop constraint if exists "catalog_import_platform_check";`);

    this.addSql(`alter table if exists "catalog_import" add column if not exists "image_base_url" text null;`);
    this.addSql(`alter table if exists "catalog_import" add constraint "catalog_import_platform_check" check("platform" in ('shopify', 'woocommerce', 'bigcommerce', 'magento', 'wix', 'opencart', 'waylo'));`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "catalog_import" drop constraint if exists "catalog_import_platform_check";`);

    this.addSql(`alter table if exists "catalog_import" drop column if exists "image_base_url";`);

    this.addSql(`alter table if exists "catalog_import" add constraint "catalog_import_platform_check" check("platform" in ('shopify', 'woocommerce', 'bigcommerce', 'magento', 'wix', 'waylo'));`);
  }

}
