import { Migration } from "@medusajs/framework/mikro-orm/migrations";

// Order rules were renamed to quantity rules. Renames the table, its primary key and its indexes in place, so
// existing rules keep their rows and ids.
export class Migration20261201160000 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "order_rule" rename to "quantity_rule";`);
    this.addSql(`alter table if exists "quantity_rule" rename constraint "order_rule_pkey" to "quantity_rule_pkey";`);
    this.addSql(`alter index if exists "IDX_order_rule_deleted_at" rename to "IDX_quantity_rule_deleted_at";`);
    this.addSql(`alter index if exists "IDX_order_rule_variant_id_unique" rename to "IDX_quantity_rule_variant_id_unique";`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter index if exists "IDX_quantity_rule_variant_id_unique" rename to "IDX_order_rule_variant_id_unique";`);
    this.addSql(`alter index if exists "IDX_quantity_rule_deleted_at" rename to "IDX_order_rule_deleted_at";`);
    this.addSql(`alter table if exists "quantity_rule" rename constraint "quantity_rule_pkey" to "order_rule_pkey";`);
    this.addSql(`alter table if exists "quantity_rule" rename to "order_rule";`);
  }

}
