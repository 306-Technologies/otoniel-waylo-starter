import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_pages_blocks_faq_contact_link_appearance" AS ENUM('primary', 'outline', 'link');
  CREATE TYPE "payload"."enum__pages_blocks_faq_v_contact_link_appearance" AS ENUM('primary', 'outline', 'link');
  ALTER TABLE "payload"."pages_blocks_faq" ADD COLUMN "intro" varchar;
  ALTER TABLE "payload"."pages_blocks_faq" ADD COLUMN "contact_link_label" varchar;
  ALTER TABLE "payload"."pages_blocks_faq" ADD COLUMN "contact_link_href" varchar;
  ALTER TABLE "payload"."pages_blocks_faq" ADD COLUMN "contact_link_appearance" "payload"."enum_pages_blocks_faq_contact_link_appearance" DEFAULT 'primary';
  ALTER TABLE "payload"."pages_blocks_faq" ADD COLUMN "contact_link_new_tab" boolean DEFAULT false;
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD COLUMN "intro" varchar;
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD COLUMN "contact_link_label" varchar;
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD COLUMN "contact_link_href" varchar;
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD COLUMN "contact_link_appearance" "payload"."enum__pages_blocks_faq_v_contact_link_appearance" DEFAULT 'primary';
  ALTER TABLE "payload"."_pages_blocks_faq_v" ADD COLUMN "contact_link_new_tab" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payload"."pages_blocks_faq" DROP COLUMN "intro";
  ALTER TABLE "payload"."pages_blocks_faq" DROP COLUMN "contact_link_label";
  ALTER TABLE "payload"."pages_blocks_faq" DROP COLUMN "contact_link_href";
  ALTER TABLE "payload"."pages_blocks_faq" DROP COLUMN "contact_link_appearance";
  ALTER TABLE "payload"."pages_blocks_faq" DROP COLUMN "contact_link_new_tab";
  ALTER TABLE "payload"."_pages_blocks_faq_v" DROP COLUMN "intro";
  ALTER TABLE "payload"."_pages_blocks_faq_v" DROP COLUMN "contact_link_label";
  ALTER TABLE "payload"."_pages_blocks_faq_v" DROP COLUMN "contact_link_href";
  ALTER TABLE "payload"."_pages_blocks_faq_v" DROP COLUMN "contact_link_appearance";
  ALTER TABLE "payload"."_pages_blocks_faq_v" DROP COLUMN "contact_link_new_tab";
  DROP TYPE "payload"."enum_pages_blocks_faq_contact_link_appearance";
  DROP TYPE "payload"."enum__pages_blocks_faq_v_contact_link_appearance";`)
}
