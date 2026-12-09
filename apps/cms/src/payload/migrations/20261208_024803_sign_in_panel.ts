import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "payload"."sign_in_panel_benefits" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "payload"."sign_in_panel" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"quote" varchar,
  	"quote_name" varchar,
  	"quote_role" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload"."sign_in_panel_benefits" ADD CONSTRAINT "sign_in_panel_benefits_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "payload"."sign_in_panel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload"."sign_in_panel" ADD CONSTRAINT "sign_in_panel_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "payload"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "sign_in_panel_benefits_order_idx" ON "payload"."sign_in_panel_benefits" USING btree ("_order");
  CREATE INDEX "sign_in_panel_benefits_parent_id_idx" ON "payload"."sign_in_panel_benefits" USING btree ("_parent_id");
  CREATE INDEX "sign_in_panel_image_idx" ON "payload"."sign_in_panel" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "payload"."sign_in_panel_benefits" CASCADE;
  DROP TABLE "payload"."sign_in_panel" CASCADE;`)
}
