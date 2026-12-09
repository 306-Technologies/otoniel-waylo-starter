import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."_locales" AS ENUM('en');
  CREATE TYPE "payload"."enum__pages_v_published_locale" AS ENUM('en');
  ALTER TYPE "payload"."enum_users_role" ADD VALUE 'sync';
  ALTER TYPE "payload"."enum_users_role" ADD VALUE 'storefront';
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "snapshot" boolean;
  ALTER TABLE "payload"."_pages_v" ADD COLUMN "published_locale" "payload"."enum__pages_v_published_locale";
  CREATE INDEX "_pages_v_snapshot_idx" ON "payload"."_pages_v" USING btree ("snapshot");
  CREATE INDEX "_pages_v_published_locale_idx" ON "payload"."_pages_v" USING btree ("published_locale");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."users" ALTER COLUMN "role" SET DATA TYPE text;
  ALTER TABLE "payload"."users" ALTER COLUMN "role" SET DEFAULT 'editor'::text;
  DROP TYPE "payload"."enum_users_role";
  CREATE TYPE "payload"."enum_users_role" AS ENUM('admin', 'editor', 'preview');
  ALTER TABLE "payload"."users" ALTER COLUMN "role" SET DEFAULT 'editor'::"payload"."enum_users_role";
  ALTER TABLE "payload"."users" ALTER COLUMN "role" SET DATA TYPE "payload"."enum_users_role" USING "role"::"payload"."enum_users_role";
  DROP INDEX "payload"."_pages_v_snapshot_idx";
  DROP INDEX "payload"."_pages_v_published_locale_idx";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "snapshot";
  ALTER TABLE "payload"."_pages_v" DROP COLUMN "published_locale";
  DROP TYPE "payload"."_locales";
  DROP TYPE "payload"."enum__pages_v_published_locale";`)
}
