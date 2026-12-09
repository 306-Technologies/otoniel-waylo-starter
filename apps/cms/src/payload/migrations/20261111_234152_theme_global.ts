import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "payload"."enum_theme_preset" AS ENUM('default', 'ocean', 'forest');
  CREATE TYPE "payload"."enum_theme_mode" AS ENUM('light', 'dark', 'system');
  CREATE TABLE "payload"."theme" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"preset" "payload"."enum_theme_preset" DEFAULT 'default' NOT NULL,
  	"brand_colour" varchar,
  	"mode" "payload"."enum_theme_mode" DEFAULT 'light' NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  `)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."theme" CASCADE;
  DROP TYPE "payload"."enum_theme_preset";
  DROP TYPE "payload"."enum_theme_mode";`)
}
