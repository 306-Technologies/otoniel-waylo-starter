---
name: plugin-migration
description: Generate and run a database migration after changing a Medusa data model in a plugin. Use when editing a model under plugins/*/src/modules/*/models, adding a field or table, or when the database is out of sync with a model.
disable-model-invocation: true
---

# Plugin database migration

This changes the database schema. Models live in `plugins/<plugin>/src/modules/<module>/models/`. Migrations are generated into the module's `migrations/` folder.

1. **Edit the model.** Keep indexes and check constraints intact. Read the plugin's `AGENTS.md` first if it handles money, stock, or idempotency.
2. **Generate:** `pnpm --filter @waylo-commerce/<plugin> db:generate`. Pick the module you changed if asked.
3. **Read the generated migration** before running it. It should only do what you intended: no unexpected drops, renames, or type changes.
4. **Run it locally:** `pnpm db:migrate` (root).
5. **Rebuild the plugin** (`pnpm --filter @waylo-commerce/<plugin> build`) so tests and `start` use the new schema.
   A hand-written migration needs a class and file name no other module uses: Medusa records migrations by name in one shared table, so a second `Migration20261201170000` in another module is silently skipped.
6. **Commit the migration** with the model change. Never edit or delete a committed migration. Add a new one. The pre-commit hook and CI block edits to committed migrations.

## Stop and confirm first
- Dropping a column or table, narrowing a type, adding `NOT NULL` without a default to a populated table, or renaming (the generated diff may drop and re-add the column, losing data).
- Anything against a shared, staging, or production database. Never run migrations there unless asked.
- Every tenant has its own database, so a migration must be safe to run across many databases.

## Before you call it done
- The migration applies on a clean database and on one at the previous state.
- If the change alters an API or event shape, the spec in `docs/specs/` is updated.
- Integration tests touching the model pass.

## Handoff summary (paste into the PR)
Model change and why / migration file and what the SQL does / impact on existing rows / rollback plan / what was not run against a real database.
