# 0019: Catalog sync from Medusa to Payload

Status: accepted
Date: 2026-11-12
Revised: 2026-11-12 (`medusaUpdatedAt` is the sender's read time, not Medusa's `updated_at`; translation sync deferred; Medusa 2.22 events checked; a full sync includes soft-deleted rows, archives and un-archives)
Supersedes: the access helpers of [0017](0017-storefront-pages-from-payload-blocks.md) (`notPreview`, signed-in page reads)

## Context
- Merchants want to enrich products, categories and collections with content (long-form copy, extra images, SEO, highlights) and to pick products for page sliders, without touching Medusa.
- [0017](0017-storefront-pages-from-payload-blocks.md) has page blocks reference products, categories and collections by typed handle, and never store prices or names. A renamed handle silently breaks a slider.
- [0014](0014-payload-runs-inside-the-storefront.md) left product and category sync "to be specified" and forbids either side reading the other's tables. `plugin-shortlist.md` says to build it from the Medusa Payload tutorial rather than adopt a 0.x package.
- The tutorial (docs.medusajs.com, "Payload integration") pushes Medusa products, options and variants to Payload over REST, keyed by a `medusa_id` field. It doesn't fit this repo as written:
  - It gates Medusa-owned fields with an `is_from_medusa=true` query flag, which any client can send.
  - It has one hand-written workflow per entity and action, so each new entity copies them all.
  - It runs Payload inside the storefront and keeps the Payload id in product metadata.
  - It doesn't cover categories or collections.
- Products here can be limited to sales channels and companies, so product content can't be public the way pages and media are.
- More entities will follow, so adding one must be a small, repeatable change.

## Decision
- **Direction.** One way: Medusa to Payload. Payload never writes to Medusa, so there is no loop to break.
- **Ownership.** Medusa owns everything it already has (ids, handles, titles, descriptions, options, variants, status, the category tree, collection membership). In Payload these fields are read-only for every human user and writable only by the `sync` role. Payload owns only content added around them. Editors never override a Medusa value. Field lists are in the [catalog contract](../specs/content/catalog.md).
- **Plugin.** `@waylo-commerce/cms-sync` (`plugins/cms-sync`) holds a Payload REST client, a registry of synced entities, generic workflows, one subscriber, a job and the admin routes. With `CMS_SYNC_URL` unset the plugin records nothing and the admin page says sync is off.
- **Registry.** Each synced entity is one definition file: the Medusa entity and Query fields, the Payload collection, the events that upsert or archive it, the entities it depends on, and a pure `toDocument` mapper. Entities that belong to a product (variants, options, option values) are not entities of their own: their events re-sync their products. The first set is product (options and variants embedded), product category and product collection. A new entity follows the `add-cms-sync-entity` skill.
- **Writing.** The subscriber records a pending sync item per record (one per entity and id, newest event wins) and never throws on CMS errors, so a Medusa save never fails because the CMS is down. A job sends pending items in batches as upserts keyed by `medusaId`, with retries and backoff on the automations schedule ([0018](0018-automations-are-our-own-plugin.md)). Each document stores when the sender started reading it from Medusa (`medusaUpdatedAt`, taken from the Medusa process's clock before the Query read), and the CMS ignores a write older than what it has, so out-of-order deliveries can't roll a document back. The CMS enforces this in a `beforeChange` hook and answers such a write with success and the stored document, so a stale event is never retried. A create that loses a race on `medusaId` is retried as an update. The read time is used rather than Medusa's `updated_at` because a variant or option change doesn't move the product's `updated_at`; the sender reads the whole record before each write, so a read that starts later always sees the more current state: an edit after that time has its own event and its own later read. This holds as long as one write per record is in flight, across the job and a full sync together.
- **Deletes.** A deleted Medusa record is archived in Payload (`archived`, `archivedAt`), keeping its Medusa fields as last synced and all editor content. Archived documents drop out of pickers. Nothing is hard-deleted.
- **Initial sync.** A backfill run per entity, or for all entities in dependency order, pages through Medusa with Query (soft-deleted rows included) and uses the same upsert path, so running it again is safe. It also archives records with `deleted_at` and CMS documents Medusa no longer returns (after the full pass, dated with the run's start time so records created during the run are kept), and un-archives restored ones, since every non-archive write sends `archived: false`. A run keeps a cursor and counts, survives restarts and shows progress and failures on an admin page.
- **Visibility.** Every product syncs, whatever its status or sales channel. Medusa stays the only judge of who sees what: the storefront fetches products from Medusa first (prices, channel, company rules) and only then reads their Payload content by `medusaId`. Synced collections are never readable anonymously.
- **CMS roles.** Two API-key roles join `admin`, `editor` and `preview` (0017): `sync` reads and writes synced collections, and `storefront` reads them. Beyond that, both get only what an anonymous caller gets (published pages, media, the theme), their own user record and their own admin preferences. `preview` gets no catalog access: draft previews read products through the storefront server, which uses its own key. Neither can open the admin panel. Medusa holds the `sync` key, the storefront server the `storefront` key. Because API keys are signed-in users too, 0017's `notPreview` rule (signed in and not preview) becomes `staffOnly` (`admin` or `editor`) for pages, media, the theme and Payload's own collections, and draft pages are readable by staff and `preview` only.
- **Localisation.** Payload localisation is on from the start, with `en` as the only and default locale and fallback to it. Payload-owned text fields are localised. Medusa-owned text is localised too and filled per locale from Medusa's translation module, with the base value as the default locale. A missing translation is left out of the write, so Payload falls back to `en`. In Medusa 2.22 the module is behind `MEDUSA_FF_TRANSLATION` (off by default) and translation edits emit no event, so the first sync writes base values as `en` only. Translation sync is a later step: it needs the flag, reads the raw `translations` entity (to tell a missing translation from one equal to the base value) and runs on a schedule. Adding a language is configuration and translations, not a migration. Existing pages and the theme are not localised by this change.
- **Language choice.** Buyers choose their language; it doesn't follow the country in the URL. The choice is a `locale` cookie, also saved on the customer when signed in. The switcher is hidden while there is one locale. Storefront CMS reads pass `locale`.
- **Page blocks.** The product rail and category grid gain an optional picker over synced documents, an additive v1 change. The block keeps the Medusa id, so renaming a handle no longer breaks it. Typed handles keep working.
- **Medusa admin access.** Area `settings_cms_sync` covers `/admin/cms-sync*` and `/settings/cms-sync*`. Reads aren't restricted (run status and record ids only). Writes start runs or retry items, which only copy the store's own catalog to its configured CMS, so they aren't Super Admin only.
- **Env.** `apps/api`: `CMS_SYNC_URL`, `CMS_SYNC_API_KEY`. `apps/web`: `CMS_STOREFRONT_API_KEY`. All added to the env templates.

Rejected:
- The tutorial's `is_from_medusa` query flag: a client-controlled flag can't guard data.
- One workflow per entity and action: every new entity would copy all of them.
- Two-way sync: Medusa would need conflict rules for fields editors can't own anyway.
- Storing the Payload id in Medusa metadata: lookups by `medusaId` need nothing on the Medusa side.
- Payload reading Medusa's tables: 0014 forbids crossing schemas.
- Syncing only some products: visibility depends on buyer, channel and company, which Medusa already decides at read time.

## Consequences
- Content is eventually consistent: seconds behind Medusa, longer while the CMS is down. A product reaches the CMS only after its first sync, so a new store runs the backfill once.
- Each synced entity adds a Payload collection and migration, a registry entry and tests. The skill keeps them in step.
- Any change to an option or variant re-sends the whole product document. Products with very many variants make large documents *(verify a size limit with real catalogs)*.
- Localised fields live in Payload's `_locales` tables, so the CMS queries for synced collections join them even with one locale.
- Event names and payloads were checked against the installed Medusa 2.22 source. Events carry only `{ id }`, so variant, option and option value events look up their products, and a shared option re-syncs every product that uses it.
- The `storefront` key reads every synced product, including drafts and products limited to a sales channel or company. It lives only on the storefront server and is never sent to a browser.
- Medusa emits no event for a restored soft delete, for child categories deleted with their parent, or for sibling rank changes when a category moves. A full sync (the backfill run) reconciles them and un-archives a restored record; the admin page offers it.
