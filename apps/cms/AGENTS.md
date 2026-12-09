# apps/cms: Payload CMS

Payload 3 in its own Next.js app ([ADR 0015](../../docs/adr/0015-payload-runs-as-its-own-app.md)). It is Next.js only because Payload needs it; the storefront is `apps/web`. Root `AGENTS.md` rules apply.

## Commands
- `pnpm dev:cms` (root), admin on http://localhost:8001/admin.
- `pnpm --filter @waylo-commerce/cms check-types | lint | build | test:unit`
- `test:integration:http` needs Postgres (`DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, as in CI). It creates and drops its own database.
- `pnpm cms:migrate` (root) runs the migrations.

## How it is put together
- Config in `src/payload.config.ts`, collections in `src/payload/collections`. `src/app/(payload)` is Payload's generated admin and REST routes; never edit it by hand.
- `/admin` and `/api` on this app's host belong to Payload. `PAYLOAD_SERVER_URL` is that host; cookie auth only accepts requests from it.
- Tables live in the `payload` schema of the tenant database ([ADR 0014](../../docs/adr/0014-payload-runs-inside-the-storefront.md)). Never query Medusa's `public` tables from Payload, or the other way round.
- GraphQL is off. REST needs a role that `src/payload/access.ts` allows (signed in is not enough), except anonymous reads of published `pages`, of `media` and of the `theme` global ([ADR 0017](../../docs/adr/0017-storefront-pages-from-payload-blocks.md), [content contract](../../docs/specs/content/README.md)). Never open another collection or global.
- Page content follows the contract in `docs/specs/content/`. Change the contract first, and keep block `slug`s and `dbName`s once shipped. One block per file in `src/payload/blocks`, built with `defineBlock` (adds `anchorId` and `background`), `dbName` `pages_blocks_<name>`. Contract values (reserved slugs, link allowlist, enums) live in `content-rules.ts`; the contract test fails if they drift.
- Roles: people are `admin` and `editor`; `preview`, `sync` and `storefront` are API-key users that never get the admin panel ([ADR 0017](../../docs/adr/0017-storefront-pages-from-payload-blocks.md), [ADR 0019](../../docs/adr/0019-catalog-sync-from-medusa-to-payload.md)). A new collection or global sets its own access with the helpers in `src/payload/access.ts`; "signed in" is never enough, because API keys are signed in too. Synced catalog collections are built with `defineCatalogCollection` (`src/payload/catalog/define.ts`), which sets their access, the Medusa-owned/editor-owned field split and the stale-write hook; never hand-roll one. Payload's own collections get `staffOnly` from `default-access.ts`, except `payload-preferences`, which keeps Payload's owner-only rule. Access reads `req.user.role`, never the token.

## Gotchas
- First CMS user: set `PAYLOAD_ALLOW_FIRST_USER=true`, sign up at `/admin` (the first user is always an admin), then unset it. Without the flag every create without a signed-in user is refused, including local API calls from seed scripts. Pass a `user` or set the flag.
- After changing a collection: `pnpm --filter @waylo-commerce/cms payload migrate:create <name>`, then `payload generate:types` and `payload generate:importmap`. Commit all three outputs. Development pushes the schema itself; releases run `pnpm cms:migrate`. The initial migration was edited by hand to create the `payload` schema, which Payload doesn't do. Keep that line.
- Migrations don't run on startup: Payload would run them on the first request, with no lock between instances. Containers run them when `RUN_MIGRATIONS=true`, on exactly one CMS instance per tenant.
- `migrate:create` asks whether new columns are renames of dropped ones. It needs a terminal; answer "create" unless data must move.
- Media goes to S3 when `S3_BUCKET` is set (always in production) and to `apps/cms/media` otherwise. `alwaysInsertFields` keeps the schema the same either way.
- The package is ESM (Payload requires it). CommonJS config files must be `.cjs`.
- Before deploying code older than migration `20261112_190208_catalog_roles_localisation`, disable the API keys of every `sync` and `storefront` user. Older code treats unknown roles as staff, so those keys would become write credentials.
