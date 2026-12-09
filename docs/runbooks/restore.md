# Restore a database to a point in time

Restores one tenant's Postgres to a chosen moment, into a separate database first, so the live one is untouched until you decide.

## Requirements
- Point-in-time recovery: continuous WAL archiving plus a base backup at least daily, kept 14 days, in storage outside the database host. With Postgres in the hosting platform this is its backup feature with WAL archiving to S3-compatible storage *(verify on the platform: the PITR option and retention)*; with a managed Postgres it is the provider's PITR.
- A restore is tested monthly into a scratch environment, and logged in [README.md](README.md).

## Steps
1. Pick the target time (UTC), just before the damage. Find it in the logs or traces for that tenant ([observability.md](../observability.md)).
2. Restore the backup to a **new** database or instance at that time (provider "restore to point in time", or a base backup plus `recovery_target_time` in `postgresql.conf` and `recovery.signal`).
3. Check the restored copy: connect read-only, check the newest `order.created_at`, and that the rows you need are there.
4. Choose one:
   - **Copy back a few rows**: export them from the copy (`\copy (select …) to …`) and insert them in the live database. Prefer this when only some data was lost.
   - **Switch the tenant over**: stop the worker and server, point `DATABASE_URL` (in the secrets store) at the restored database, start the server (it migrates if the code is newer than the backup), then the worker. Everything written after the target time is lost.
5. Payload (CMS) data lives in the same database under the `payload` schema, so it goes back to the same time.
6. Keep the old database for 7 days, then delete it.
