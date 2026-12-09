# Database operations

One tenant, one database ([ADR 0009](../adr/0009-one-tenant-one-database.md)). These rules keep many tenant databases healthy.

## Connection pooling
- Each server and worker process holds its own pool. Medusa's default is fine for small tenants. Set `DATABASE_POOL_MAX` (and optionally `DATABASE_POOL_MIN`) to cap it; keep (servers + workers) x max below the database's `max_connections` minus 10 for admin and migrations.
- Setting the pool replaces Medusa's SSL handling, so the `DATABASE_URL` must carry `sslmode` (`?sslmode=disable` on a private network).
- With many tenants on one Postgres, put PgBouncer in session mode in front of it *(verify: Medusa and MikroORM with transaction pooling are untested)*.

## Backups
Point-in-time recovery for every tenant: see [restore.md](restore.md). Backups are encrypted at rest and stored apart from the database host.

## Migrations across tenants
- Migrations only go forward and must work with the code before and after them (add a nullable column, backfill, then make it required in a later release). Never edit a committed migration.
- A single-tenant deploy migrates on server start (`RUN_MIGRATIONS=true` on exactly one server).
- Several tenants with the same release: run the server image's `migrate-tenants <file>`, where each line of the file is `<tenant_id> <database_url>`. It migrates one tenant at a time with the image's code, prints only tenant IDs, and stops at the first failure, leaving later tenants on the old schema, which the old release still runs on. Build the file from the secrets store into a temporary path and delete it afterwards.
  ```sh
  docker run --rm --env-file <(…) -v /tmp/tenants.txt:/tenants.txt:ro ghcr.io/<owner>/waylo-commerce-server:<sha> migrate-tenants /tenants.txt
  ```
- After a failure: fix the migration in a new release, then rerun; tenants already migrated are skipped (Medusa records applied migrations).
