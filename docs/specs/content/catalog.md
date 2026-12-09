# Catalog contract

Products, categories and collections that Medusa syncs into the CMS, and how the storefront reads them. Decision: [ADR 0019](../../adr/0019-catalog-sync-from-medusa-to-payload.md). Version 1.

The CMS collections are in `apps/cms/src/payload/collections/catalog-*.ts`. [`catalog.v1.json`](catalog.v1.json) is the JSON Schema for each document as the storefront reads it (one `$def` per collection, reusing the page contract's `media` and `lexical`). A contract test checks it against Payload's generated schema, and the integration test checks a real read.

## Collections

| Payload slug | Medusa entity | Sync events |
|---|---|---|
| `catalog-products` | `product`, with its options and variants | `product.created`, `.updated`, `.deleted`; `product-variant.created`, `.updated`, `.deleted`; `product-option.created`, `.updated`, `.deleted`; `product-option-value.updated`, `.deleted` |
| `catalog-categories` | `product_category` | `product-category.created`, `.updated`, `.deleted` |
| `catalog-collections` | `product_collection` | `product-collection.created`, `.updated`, `.deleted` |

Event names are Medusa 2.22's workflow events. Every event carries only `{ id }`:

- A variant, option or option value event re-syncs its products, looked up with Query (soft-deleted rows included for deletes). An option can be shared by several products in 2.22, so one option event can re-sync many.
- Medusa emits no event when a soft delete is restored, when a deleted category's children are deleted with it, or when moving a category changes its siblings' rank. A full sync reconciles these (see Writing); it runs from the admin page (Settings, CMS sync).

## Fields every synced document has

Medusa-owned, read-only in the admin panel, written only by the `sync` role.

| Field | Type | Notes |
|---|---|---|
| `medusaId` | text, unique | The Medusa id. Every lookup uses it. |
| `medusaUpdatedAt` | date | The time the sender started reading the record from Medusa, taken from the Medusa process's clock before the Query read begins. A write older than the stored value is ignored. Not Medusa's `updated_at`: a variant or option change doesn't move the product's. |
| `syncedAt` | date | When the CMS last accepted a write. |
| `archived` | boolean | `true` once the record is deleted in Medusa. |
| `archivedAt` | date or null | |

## `catalog-products`

Medusa-owned:

| Field | Type | Localised |
|---|---|---|
| `handle` | text | no |
| `title`, `subtitle` | text | yes |
| `description` | text (plain, as Medusa stores it) | yes |
| `status` | `draft`, `proposed`, `published`, `rejected` | no |
| `options` | array of `{ medusaId, title, values: [{ medusaId, value }] }` | `title` and `value`: yes |
| `variants` | array of `{ medusaId, title, sku, optionValueIds: [medusaId] }` | `title`: yes |
| `categories` | relationship, many, to `catalog-categories` | no |
| `collection` | relationship to `catalog-collections`, or null | no |

Payload-owned (editors), all optional:

| Field | Type | Localised |
|---|---|---|
| `content` | rich text (same Lexical subset as pages) | yes |
| `highlights` | array of `{ text }`, 8 at most | yes |
| `gallery` | array of `{ image }`, uploads to `media`, 20 at most | `alt` lives on the media document |
| `seo` | `{ title, description, image }` | `title`, `description`: yes |

No price, stock, image URL from Medusa, sales channel or company data is synced. The storefront takes those from Medusa.

## `catalog-categories`

Medusa-owned: `handle`, `name` (localised), `description` (localised), `parent` (relationship to `catalog-categories` or null), `rank`, `isActive`, `isInternal`.

Payload-owned: `content`, `image` (upload to `media`), `seo`, as on products.

The storefront never shows Payload content for a category Medusa doesn't return (inactive and internal ones included).

## `catalog-collections`

Medusa-owned: `handle`, `title` (localised).

Payload-owned: `content`, `image`, `seo`, as on products.

## Access

| Caller | Read | Write |
|---|---|---|
| Anonymous | refused | refused |
| `storefront` role (API key) | all documents, archived included | refused |
| `sync` role (API key) | all documents | create and update Medusa-owned fields only; never deletes |
| `admin`, `editor` | all documents | Payload-owned fields only; never create or delete |
| `preview` | refused | refused |

Field access enforces the split. A request can't change which fields it may write.

## Reading (storefront)

```text
GET {CMS_URL}/api/catalog-products?where[medusaId][in]=<ids>&locale=<locale>&fallback-locale=en&depth=1&limit=<n>
Authorization: users API-Key <CMS_STOREFRONT_API_KEY>
```

- Server-side only, like every CMS read ([content contract](README.md)). The ids come from products Medusa has just returned for this buyer, so content never reaches a buyer who can't see the product.
- Ids are Medusa ids, checked against `^[a-z]+_[A-Za-z0-9]{1,64}$` before the request, built with `URLSearchParams`, 100 per request at most.
- Archived documents are ignored. A missing document, a CMS error or a 1.5-second timeout means no extra content: the product renders from Medusa alone.
- Images follow the [Media](README.md#media) rules. Rich text follows [Rich text](README.md#rich-text).
- Categories and collections are read the same way from their collections.

## Writing (Medusa)

```text
POST  {CMS_SYNC_URL}/api/catalog-<entity>                (create)
PATCH {CMS_SYNC_URL}/api/catalog-<entity>?where[medusaId][equals]=<id>   (update)
Authorization: users API-Key <CMS_SYNC_API_KEY>
```

- Upsert by `medusaId`: update first, create when nothing matched. A create refused because the `medusaId` already exists (a concurrent sync) is retried as an update.
- Bodies hold Medusa-owned fields only, one locale per request (`?locale=`), the default locale first.
- A write whose `medusaUpdatedAt` is older than the stored one changes nothing and still succeeds, returning the stored document, so the sender treats it as done. The CMS checks this in a hook; the sender's value is never trusted to skip it.
- Every sync create and update carries `medusaUpdatedAt`, archive writes included. A write without it, with an invalid date, or more than five minutes in the future is refused with 400.
- Archiving is an update setting `archived: true` and `archivedAt`. Every other write sends `archived: false` and `archivedAt: null`, so a restored record is un-archived.
- The stale check reads and then writes without a row lock, so the sender never has two writes for one `medusaId` in flight at once, across the job and a full sync together.
- A full sync queues every record for the normal send, entity by entity in link order (categories, collections, products), paging through Medusa with soft-deleted rows included. The send reads each record again, upserts a live one and archives a deleted one. After each entity's records it sweeps the CMS for documents that aren't archived and were last written before the run started (taken once, kept across restarts), and queues those whose `medusaId` Medusa has no record of, even deleted. A record created during the run is written after the start time, so the sweep never lists it, and the send re-reads Medusa before archiving anything.
- Sync writes pass `overrideLock=true`, so a document an editor has open is still updated. They only change Medusa-owned fields, which an editor's save never writes.
- Payload answers a bulk update with 400 when any document fails, including for a document lock or an error it hides (`isPublic: false`). The sender retries those, and 5xx, 408, 423, 429 and network failures, with backoff for about a day. Any other 4xx fails at once and waits for a retry from the admin page or the next change.
- Duplicating a synced document is off (`/duplicate` answers 404).
- Images editors add (`gallery`, `image`, `seo.image`) go to the public `media` collection, so they are public even for a restricted product. The admin panel says so on each image field.

## Localisation

- Locales: `en` only, default `en`, `fallback: true`.
- The first sync writes Medusa's base values as `en` only. Translation sync comes later ([ADR 0019](../../adr/0019-catalog-sync-from-medusa-to-payload.md), Localisation); the rules below apply then.
- A locale with no translation in Medusa is left out of the write (never sent as `""`), so Payload falls back to `en`.
- A new locale is added to the CMS config and to the storefront's locale list together.

## Changes

- Additive within v1: a new optional field, a new collection, a new enum value the storefront treats as unknown.
- A removed or renamed field, or a new required field, is v2 and ships with both apps in one release.
