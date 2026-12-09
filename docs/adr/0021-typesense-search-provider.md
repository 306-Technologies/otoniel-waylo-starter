# 0021: Typesense as the search engine, through Medusa's Search module

Status: proposed
Date: 2026-11-16

## Context
- Medusa 2.22 ships a Search module: index definitions in `src/search/*.ts`, an event subscriber that keeps them current, versioned rebuilds when a definition changes, a reseed when an index comes back empty, and `POST /store/search`, which the storefront's InstantSearch adapter already uses. The default engine is Postgres.
- The store needs a dedicated search engine (typo tolerance, relevance, fast facets) without moving search out of Medusa. It must work as a self-contained connector: configured from env, writing only its own collections, and leaving any other collections on the same Typesense cluster alone.
- `plugin-shortlist.md` put Meilisearch on hold until the search boundary was settled, and there is no maintained Typesense package for Medusa v2.

## Decision
- **A provider, not a new stack.** `@waylo-commerce/search` (`plugins/search`) is a Typesense provider for Medusa's Search module (`identifier: "typesense"`). Indexing, event ingestion, reindexing and `/store/search` stay native. The index definitions stay in `apps/api/src/search`.
- **Connector.** A small fetch client over Typesense's REST API (collections, JSONL import with `action=upsert`, delete by filter, truncate, `multi_search`). No SDK dependency. The key travels in the `X-TYPESENSE-API-KEY` header and never appears in an error.
- **Config.** `TYPESENSE_URL` and `TYPESENSE_API_KEY`. With the URL unset, nothing changes: Postgres stays the engine. With it set, the preset registers the Search module with Typesense as `default_provider`, and keeps Postgres registered so a switch can drop the indexes it held. https is required in production; plain http only for localhost, or with `TYPESENSE_ALLOW_HTTP=true` outside production.
- **Isolation.** Collections are named `waylo_commerce_<TENANT_ID>_<index>_v<version>` (the module's `index_prefix`). The provider refuses to write, clear or delete any collection outside `waylo_commerce_<TENANT_ID>_` and lists only those, so a tenant never touches another tenant's collections or another system's. With Typesense on, `TENANT_ID` may not contain `_`, or tenant `acme`'s prefix would also cover `acme_eu`'s collections. Production keys should be scoped to that prefix *(verify with the hosting setup)*.
- **What is indexed.** Products (title, description, variant SKUs and barcodes, categories, collection, product type, tags, option values, filterable product attribute values (`attribute_values`, `<handle>:<value>`, one field so a new attribute needs no rebuild), selected metadata keys, an in-stock flag, status, sales channels, per-currency base prices for sorting and price facets) and categories (name, description, handle, parent, active and internal flags, rank). `/store/search` narrows products to published ones in the publishable key's sales channels, and categories to active, public ones.
- **Live price and stock.** Hits identify products. What a buyer pays and what is in stock depend on region, customer group, price lists and stock location, so the storefront reads them from `/store/products` for the hit ids at request time. Indexed prices are only used to sort and filter.
- **B2B catalog fields.** SKUs and barcodes (barcode, EAN and UPC) are searchable above the title, so an exact part number ranks its product first. On Typesense they are also excluded from typo tolerance; Medusa's Postgres provider refuses per-field typo settings, so there they keep the index-wide setting. `collection`, `product_type` and `metadata_<key>` for the keys in `METADATA_FACET_KEYS` are facets; adding a key is a schema change and rebuilds the index. Medusa's "Default option" placeholder is left out of `option_values`.
- **In stock.** `in_stock` is true when a variant doesn't manage inventory, or when every inventory item it needs has stocked minus reserved quantity covering its required quantity at the stock locations of the product's sales channels. Backorders don't count. It is one flag across the product's channels, so with several channels on different locations a product stocked for one channel shows in stock on the other *(verify if a tenant runs channels on separate warehouses)*. It is a filter and facet only; quantities shown to buyers stay live.
- **First version scope.** Flat scalar and array fields. Object, geo and vector fields, `distinct`, `min_score`, cursors, query-time locales and the `$not`, `$exists` and `$like` filters are refused with a clear error rather than approximated.

Rejected:
- A separate search service or a sync outside Medusa: duplicates what the Search module already does (events, versions, reseeding) and splits the storefront's search route.
- The `typesense` npm client: the surface we use is six endpoints, and a fetch client keeps errors free of the key.
- Indexing live prices: they vary per buyer, and price list changes emit no events, so the index would show wrong prices.

## Consequences
- Search changes are Medusa index definitions, and a definition change rebuilds the collection under a new version on the next `db:migrate` and boot.
- Switching back to Postgres (unsetting `TYPESENSE_URL`) unregisters the provider, so the module logs that it can't delete the old indexes on each migrate, and the Typesense collections stay until they are dropped by hand.
- The worker must reach Typesense, or seeding and event ingestion fail (logged by the module, retried by the event bus).
- Product events that don't fire in Medusa 2.22 (price lists, some link workflows) leave indexed base prices or links stale until a rebuild. The storefront's displayed prices are unaffected, since they are live.
- Stock, collection and type changes re-index through `inventory-level.*`, `reservation-item.*`, `product-collection.*` and `product-type.*`. Medusa 2.22 emits nothing when a sales channel is linked to a stock location, when a stock location is deleted, or when a variant is linked to an inventory item, and `inventory-item.deleted` arrives after the variant link is gone, so `in_stock` stays stale after those until the product changes or the index is rebuilt.
- Typesense filters can't escape a backtick, so filter values containing one are refused.
