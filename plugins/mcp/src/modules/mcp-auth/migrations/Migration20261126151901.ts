import { Migration } from "@medusajs/framework/mikro-orm/migrations";

export class Migration20261126151901 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table if exists "mcp_token" drop constraint if exists "mcp_token_token_hash_unique";`);
    this.addSql(`alter table if exists "mcp_rate_counter" drop constraint if exists "mcp_rate_counter_key_unique";`);
    this.addSql(`alter table if exists "mcp_confirmation" drop constraint if exists "mcp_confirmation_token_hash_unique";`);
    this.addSql(`alter table if exists "mcp_authorization_code" drop constraint if exists "mcp_authorization_code_code_hash_unique";`);
    this.addSql(`create table if not exists "mcp_audit_entry" ("id" text not null, "actor_type" text check ("actor_type" in ('user', 'customer', 'api-key')) not null, "actor_id" text not null, "client_id" text null, "endpoint" text check ("endpoint" in ('admin', 'store')) not null, "tool" text not null, "method" text null, "path" text null, "status" integer null, "refusal_code" text null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_audit_entry_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_audit_entry_deleted_at" ON "mcp_audit_entry" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_audit_entry_created_at" ON "mcp_audit_entry" ("created_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_audit_entry_actor_id_created_at" ON "mcp_audit_entry" ("actor_id", "created_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_authorization_code" ("id" text not null, "code_hash" text not null, "grant_id" text not null, "code_challenge" text not null, "redirect_uri" text not null, "expires_at" timestamptz not null, "used_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_authorization_code_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_authorization_code_deleted_at" ON "mcp_authorization_code" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mcp_authorization_code_code_hash_unique" ON "mcp_authorization_code" ("code_hash") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_client" ("id" text not null, "client_name" text not null, "redirect_uris" text[] not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_client_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_client_deleted_at" ON "mcp_client" ("deleted_at") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_confirmation" ("id" text not null, "token_hash" text not null, "actor_type" text not null, "actor_id" text not null, "call_hash" text not null, "expires_at" timestamptz not null, "used_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_confirmation_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_confirmation_deleted_at" ON "mcp_confirmation" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mcp_confirmation_token_hash_unique" ON "mcp_confirmation" ("token_hash") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_grant" ("id" text not null, "client_id" text not null, "actor_type" text check ("actor_type" in ('user', 'customer')) not null, "actor_id" text not null, "auth_identity_id" text not null, "endpoint" text check ("endpoint" in ('admin', 'store')) not null, "revoked_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_grant_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_grant_deleted_at" ON "mcp_grant" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_grant_actor_type_actor_id" ON "mcp_grant" ("actor_type", "actor_id") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_rate_counter" ("id" text not null, "key" text not null, "window_start" timestamptz not null, "count" integer not null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_rate_counter_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_rate_counter_deleted_at" ON "mcp_rate_counter" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mcp_rate_counter_key_unique" ON "mcp_rate_counter" ("key") WHERE deleted_at IS NULL;`);

    this.addSql(`create table if not exists "mcp_token" ("id" text not null, "token_hash" text not null, "grant_id" text not null, "type" text check ("type" in ('access', 'refresh')) not null, "expires_at" timestamptz not null, "used_at" timestamptz null, "created_at" timestamptz not null default now(), "updated_at" timestamptz not null default now(), "deleted_at" timestamptz null, constraint "mcp_token_pkey" primary key ("id"));`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_token_deleted_at" ON "mcp_token" ("deleted_at") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_mcp_token_token_hash_unique" ON "mcp_token" ("token_hash") WHERE deleted_at IS NULL;`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "IDX_mcp_token_grant_id" ON "mcp_token" ("grant_id") WHERE deleted_at IS NULL;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "mcp_audit_entry" cascade;`);

    this.addSql(`drop table if exists "mcp_authorization_code" cascade;`);

    this.addSql(`drop table if exists "mcp_client" cascade;`);

    this.addSql(`drop table if exists "mcp_confirmation" cascade;`);

    this.addSql(`drop table if exists "mcp_grant" cascade;`);

    this.addSql(`drop table if exists "mcp_rate_counter" cascade;`);

    this.addSql(`drop table if exists "mcp_token" cascade;`);
  }

}
