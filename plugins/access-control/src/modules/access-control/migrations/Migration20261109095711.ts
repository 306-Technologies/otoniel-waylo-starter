import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261109095711 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "access_user_role" drop constraint if exists "access_user_role_user_id_role_id_unique";`);
    this.addSql(`alter table if exists "access_role_permission" drop constraint if exists "access_role_permission_role_id_permission_unique";`);
    this.addSql(`alter table if exists "access_role" drop constraint if exists "access_role_name_unique";`);
    this.addSql(`create table if not exists "access_role" ("id" text not null, "name" text not null, "description" text null, "is_super_admin" boolean not null default false, "is_system" boolean not null default false, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "access_role_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_role_deleted_at" ON "access_role" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_access_role_name_unique" ON "access_role" ("name") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "access_role_permission" ("id" text not null, "permission" text not null, "role_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "access_role_permission_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_role_permission_role_id" ON "access_role_permission" ("role_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_role_permission_deleted_at" ON "access_role_permission" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_access_role_permission_role_id_permission_unique" ON "access_role_permission" ("role_id", "permission") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "access_user_role" ("id" text not null, "user_id" text not null, "assigned_by" text null, "role_id" text not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "access_user_role_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_user_role_role_id" ON "access_user_role" ("role_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_user_role_deleted_at" ON "access_user_role" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_access_user_role_user_id" ON "access_user_role" ("user_id") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_access_user_role_user_id_role_id_unique" ON "access_user_role" ("user_id", "role_id") WHERE deleted_at IS NULL;`);

    this.addSql(`alter table if exists "access_role_permission" add constraint "access_role_permission_role_id_foreign" foreign key ("role_id") references "access_role" ("id") on update cascade on delete cascade;`);

    this.addSql(`alter table if exists "access_user_role" add constraint "access_user_role_role_id_foreign" foreign key ("role_id") references "access_role" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table if exists "access_role_permission" drop constraint if exists "access_role_permission_role_id_foreign";`);

    this.addSql(`alter table if exists "access_user_role" drop constraint if exists "access_user_role_role_id_foreign";`);

    this.addSql(`drop table if exists "access_role" cascade;`);

    this.addSql(`drop table if exists "access_role_permission" cascade;`);

    this.addSql(`drop table if exists "access_user_role" cascade;`);
  }

}
