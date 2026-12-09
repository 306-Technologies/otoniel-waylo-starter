# plugins/cms-sync: catalog sync from Medusa to the CMS

One-way push of products, categories and collections to the Payload CMS ([ADR 0019](../../docs/adr/0019-catalog-sync-from-medusa-to-payload.md)). Contract: [`docs/specs/content/catalog.md`](../../docs/specs/content/catalog.md), "Writing". Admin routes: `docs/specs/openapi/cms-sync/`. The CMS side is `apps/cms/src/payload/catalog`.

## How it runs
- Subscriber (`SYNC_EVENT_NAMES`) queues one `cms_sync_item` per record (newest change wins), then sends at once, best-effort. The every-minute job advances a running full sync, then sends due items with backoff (`backoff.ts`, about a day, then `failed`).
- Every send goes through `send-cms-sync-item`, under the item's lock, so one write per record is in flight across the subscriber, the job, full syncs and admin retries. The CMS's stale check has no row lock.
- A full sync (`cms_sync_run`) only queues items: records per entity in registry order, then a sweep of CMS documents Medusa has no record of. The normal send does the rest.
- Admin page: Settings, CMS sync (`settings_cms_sync` area).

## Rules
- `src/cms-sync/entities` is the registry: one `defineSyncEntity` per entity, with a zod schema for its Query row (the boundary, no casts), events, links and a pure `toDocument`. A unit test checks the events against the contract's table. A new entity also needs its CMS collection.
- Variant, option and option value events carry only their own id. `childEvents` looks up their products, deleted rows included. Options are shared between products in Medusa 2.22.
- `medusaUpdatedAt` is the time the send started reading the record, taken before the Query read, never Medusa's `updated_at`. Every non-archive write sends `archived: false`.
- Read live records without `withDeleted` (it also returns deleted children); read deleted ones separately, only to archive.
- Relationship fields hold Payload ids. A record is never written with a link the CMS lacks: the send queues the link and retries.
- A send that started before the item's `requested_at` doesn't mark it synced: `updateItemIfUnchanged` compares and sets in one statement. Never replace it with a read then an update.
- Two exceptions to `docs/conventions/workflows.md`: `record-cms-sync-items` is one upsert (reset existing rows, create the rest), and `record-cms-sync-attempt` has no compensation, since the CMS write can't be undone and rolling back would only send it again. Compensation for recorded items skips rows a newer change has reset.
- Never copy fetch's error message into `CmsError`: it can contain the Authorization header.
- Logs carry ids only. With `CMS_SYNC_URL` unset nothing is recorded or sent; a bad config fails startup (module loader).

## Gotchas
- `medusa plugin:build` needs `src/admin` to exist.
- Translation sync is not built: Medusa 2.22 keeps translations behind `MEDUSA_FF_TRANSLATION`, with no edit events. The first sync writes base values as `en` only.
- The HTTP integration test (`apps/api/integration-tests/http/admin-cms-sync.spec.ts`) uses a fake CMS. Rebuild this plugin and `access-control` before running it.
