# plugins/search: Typesense provider for Medusa's Search module

Typesense engine behind Medusa's Search module ([ADR 0021](../../docs/adr/0021-typesense-search-provider.md)). The index definitions live in `apps/api/src/search`; this plugin only holds the provider. The preset (`packages/preset/src/search.ts`) registers it from `TYPESENSE_URL` and `TYPESENSE_API_KEY`.

## How it runs
- The module calls `upsertIndex` on `db:migrate` (the collection is dropped and recreated: Typesense can't change a field's type in place), seeds at boot in worker or shared mode, and calls `upsertDocuments` / `deleteDocuments` from product and category events.
- `search` and `searchMany` both go through one `POST /multi_search`.
- Dates are stored as epoch milliseconds and turned back into ISO strings on hits.

## Rules
- Every collection name must start with `collection_prefix` (`waylo_commerce_<TENANT_ID>_`). `own()` enforces it on every call; never bypass it, since the cluster may hold other systems' collections.
- Never copy fetch's error message into an error: it can contain the API key.
- `deleteDocuments` only deletes by id. That is all the module's event ingestion sends.
- Refuse a filter or option Typesense can't express. Don't approximate it.

## Gotchas
- `medusa plugin:build` needs `src/admin` to exist.
- Typesense counts a transposition (`shrit`) as two typos, and words under 7 letters get one by default.
- Local: `pnpm db:up` starts Typesense on :8118 with the key `local-typesense-key`.
