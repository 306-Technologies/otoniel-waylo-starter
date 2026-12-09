import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_product_rail" ADD COLUMN "badge" varchar;
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" ADD COLUMN "badge" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_product_rail" DROP COLUMN "badge";
  ALTER TABLE "payload"."_pages_blocks_product_rail_v" DROP COLUMN "badge";`)
}
