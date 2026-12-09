# Architecture

Status: proposed, from the Phase 1 architecture review (2026-10-19). Medusa facts are checked against the 2.21.2 package source. The cart workflow hooks, `completeCartWorkflow`, `deleteLineItemsWorkflow`, `convertDraftOrderWorkflow`, and `defineLink` facts were rechecked against 2.22.0 on 2026-10-21. Anything not checked is marked *(verify)*.

Related: `b2b-starter-review.md` (what we take from the B2B Starter), `plugin-shortlist.md` (third-party packages), `adr/` (decisions).

## Shape
- **Backend:** upstream Medusa v2 (`apps/api`). Waylo Commerce features ship as plugins in `plugins/*`.
- **Storefront:** TanStack Start (`apps/web`), with AI slots on each page type.
- **CMS:** Payload, its own app (`apps/cms`), with its tables in a `payload` schema of the tenant database ([0014](adr/0014-payload-runs-inside-the-storefront.md), [0015](adr/0015-payload-runs-as-its-own-app.md)) *(verify, confirmed at kickoff)*.
- **Data:** Postgres, one database per tenant. Redis for events, workflows, locking, and cache.

```mermaid
flowchart LR
  SF[Storefront] -->|store API + publishable key| API
  AD[Admin] -->|admin API| API
  AI[Waylo AI] -->|same store and admin APIs| API
  API[Medusa server] --> PG[(Postgres, one per tenant)]
  API --> R[(Redis)]
  W[Medusa worker] --> PG
  W --> R
  W -->|signed webhooks| EXT[Subscribers: ERP, Waylo AI, others]
  API -->|payment sessions| WP[Waylo Pay]
  WP -->|/hooks/payment| API
```

## Principles
- Build on upstream Medusa, never a fork.
- Native first. Follow the Medusa B2B Starter patterns for companies, approvals, quotes, and bulk ordering. What we reuse, adapt, or rebuild is in `b2b-starter-review.md`. Departures are recorded in `adr/`.
- One API for every client. The storefront, admin, and Waylo AI use the same documented commerce APIs.
- Contract first. OpenAPI for HTTP, versioned schemas for events, both in `specs/`.
- B2B rules are tenant settings with defaults, enforced in the backend ([0008](adr/0008-business-rules-in-the-backend.md)).
- AI comes only from Waylo AI. Payments go only through Waylo Pay.

## Plugin map and boundaries

| Package | Owns | Depends on |
|---|---|---|
| `@waylo-commerce/types` (`packages/types`) | Contracts shared by plugins, storefront, and admin: DTOs, event payloads, settings shapes | nothing |
| `@waylo-commerce/utils` (`packages/utils`) | Shared runtime utilities: UI date/time formatting | nothing |
| `@waylo-commerce/preset` (`packages/preset`) | `withWayloCommerce()`: installs and registers every core plugin, the Redis modules, and worker mode in one call ([0013](adr/0013-core-plugins-ship-through-a-preset.md)) | every core plugin |
| `@waylo-commerce/b2b-settings` | Tenant-level B2B settings and their defaults, with an admin screen | `types` |
| `@waylo-commerce/company` | Companies, employees (linked to customers), buyer roles, membership guard, company signup and invites, spending limits, credit limits and payment terms, sales rep assignments, the buyer identity token | `types`, `b2b-settings` |
| `@waylo-commerce/access-control` | Admin roles for merchant staff: per-area `view`, `edit`, `delete` permissions enforced on every admin route, seeded system roles ([0015](adr/0015-admin-access-control.md)) | `types` |
| `@waylo-commerce/automation` | Event automations: when a catalog event's record matches its conditions, a signed webhook, email or Slack message, delivered at least once with retries ([0018](adr/0018-automations-are-our-own-plugin.md)) | `types`, `admin-ui`, `utils` |
| `@waylo-commerce/approval` | Approval policies, approval requests on carts, the cart lock. Phase 1 stretch: built after the core items ship. The design stays here so the checkout hooks don't need rework | `company` |
| `@waylo-commerce/catalog-rules` | Sell units (unit, case), case sizes, minimums and increments enforced in cart, API, and checkout. Gated catalog and catalog-only mode (not built yet) | `types`, `company` |
| `@waylo-commerce/product-attributes` | Merchant-defined product attributes (text, number, yes/no, single and multiple choice) with options, per-product values, the product page's specifications and the search index's attribute facets | `types` |
| `@waylo-commerce/quote` | Quotes and messages over native draft orders and order edits | `company` |
| `@waylo-commerce/quick-order` | Validated bulk add, SKU entry, CSV upload, reorder | `types` |
| `@waylo-commerce/saved-carts` | Named carts checked out later, shared with the buyer's company | `types`, `company`, `quick-order` |
| `@waylo-commerce/webhooks` | Outbound webhook subscriptions, signing, delivery, and the delivery log | `types` |
| `@waylo-commerce/data-sync` | Inbound data APIs (catalog, prices, customer groups, stock) with source system IDs and idempotency, the full-sync export, and the reconciliation report | `types`, `webhooks` |
| `@waylo-commerce/waylo-pay` | The Waylo Pay payment provider module, and the offline methods that record a payment without processing it | `types` |
| `@waylo-commerce/tax` | A tax provider for the native tax module: percentage, flat, per-unit, volume and per-measure (weight or volume of net content) taxes, several on one line item, plus each variant's net content. Developers can replace it | `types` |
| `@waylo-commerce/invoices` | Order invoice PDFs: invoice settings (seller details, numbering, notes), gap-free invoice numbers, generation on `order.placed` and on order changes, stored through the file module, downloads for staff and buyers | `types`, `company` |
| `@waylo-commerce/storefront-sdk` (`packages/storefront-sdk`) | Typed store API client generated from `specs/openapi`, and hooks for cart, quote, checkout, and company. No UI | `types` |
| `@waylo-commerce/ai-slots` (`packages/ai-slots`) | The slot interface (placements, context, render, events), the resolver behind the setup and error states, and a mock client until Waylo's mock package is available. The slot component is in `apps/web/src/modules/ai-slots` | nothing |

Rules:
- `apps/api` is wiring only: `medusa-config.ts` through `preset`, module registration, and app-wide links. It uses the preset exactly as a generated project will.
- Core tier: every backend plugin in the table (everything under `plugins/`) is installed and registered by `preset` and can't be removed. The storefront packages are dependencies of the storefront starter. A merchant switches features off with settings. `approval` ships in core once built, off by default. Core packages release together on one version ([0013](adr/0013-core-plugins-ship-through-a-preset.md)).
- A plugin uses another only through its package exports, never its source files. Dependencies point one way, as in the table ([0002](adr/0002-b2b-domains-as-plugins.md)).
- Plugins extend core through workflow hooks, subscribers, module links, and their own routes. No core patches.
- Native modules used as is: customers and customer groups, price lists (including quantity tiers through `min_quantity`), promotions, draft orders, order edits, returns, claims and exchanges, inventory and stock locations, sales channels, tax (with the provider from the `tax` plugin), fulfillment, notifications, files.
- Product attributes are merchant-defined in `product-attributes` (see below): brand, material or case pack become attributes, filterable ones are search facets. Minimum order quantity and case sizes stay quantity rules in `catalog-rules`. Category path is native categories. Whether brand moves from `metadata.brand` to an attribute is open *(verify)*.
- Third-party packages and their licences are in `plugin-shortlist.md`. Medusa Enterprise Edition features (admin RBAC, OIDC SSO) are not used ([0011](adr/0011-no-medusa-enterprise-features.md)).
- Waylo AI integration and the connector model are specified separately, after this review.
- Commerce never calls merchant systems (ERP, inventory, marketing) directly. Their data comes in through the inbound data APIs and goes out through outbound webhooks. Connectors run outside this repo *(verify, integration spec)*.
- Search and merchandising come from Waylo AI. The native Search module backs catalog listing, filtering, and SKU lookup, on Typesense when `TYPESENSE_URL` is set and on Postgres otherwise ([0021](adr/0021-typesense-search-provider.md)). It is not a fallback when the AI slots fail *(verify with Waylo)*.

Route paths and event names below are the proposed shape. The contract in `specs/` is the source of truth once written. All money fields are `bigNumber` with a currency code beside them.

### `b2b-settings`
- **Model:** `b2b_setting` (`key` text unique, `value` json, `updated_by` text). One row per overridden key. Absent keys fall back to typed defaults in code.
- **Exports:** `getB2BSettings(container)` from `@waylo-commerce/b2b-settings/settings`, for middleware and other non-workflow code, and `getB2BSettingsStep()` from `@waylo-commerce/b2b-settings/workflows`, which wraps it. Both return every setting as `B2BSettings` (from `@waylo-commerce/types`) with defaults merged. Callers read the keys they need. Other plugins call these, never the table.
  - Why no key list: the table holds one row per changed key, so reading all of it is cheap, and `createStep` can't type a generic key list without casts.
  - Stored values are validated on read. Unknown keys are dropped, and a value of the wrong type throws a `MedusaError`.
- **Routes:** admin `GET /admin/b2b-settings`, `POST /admin/b2b-settings`. Store `GET /store/b2b-settings` returns only the keys marked public (for UI hints).
- **Events:** `b2b-setting.updated`.
- **Admin:** a settings page under Settings.
- Keys marked secret (the Waylo AI key) are encrypted at rest and write-only. Reads return `{ is_set: boolean }` *(verify, encryption approach, same as webhook secrets)*.
- Per-company overrides live on the company (see below), not here.

### `company`
- **Models:**
  - `company`: `name`, `email`, `phone`, `tax_id` (nullable), `currency_code`, `status` (`pending`, `active`, `suspended`), `settings_override` (json, keys from the settings catalogue), `metadata`.
  - `company_address`: `company_id`, `type` (`billing`, `shipping`), `is_default`, address fields matching the native customer address shape.
  - `employee`: `company_id`, `role` (`owner`, `admin`, `buyer`, `viewer`), `status` (`invited`, `active`, `removed`). Once a company has an `owner` it always keeps at least one active owner. A company created in the admin may start with no employees.
  - `spending_limit`: `employee_id`, `amount` (bigNumber), `currency_code`, `period` (`none`, `daily`, `weekly`, `monthly`, `quarterly`, `yearly`). Nullable period means the company or tenant default.
  - `company_invite`: `company_id`, `email`, `role`, `token_hash`, `expires_at`, `accepted_at`.
  - `company_credit`: `company_id` (unique), `terms_days` (int; the admin offers 14, 30 or 60), `status` (`active`, `on_hold`), `credit_limit` (bigNumber) and `currency_code`, both nullable for rows set before limits existed. No row means no net terms. No limit blocks new net-terms orders.
  - `net_terms_order`: `order_id` (unique), `company_id`, `terms_days`, `due_at`, `settled_at`. Written during checkout of an order paid by invoice (`completeCartWorkflow`'s `orderCreated` hook, with an `order.placed` backfill), so later changes to the terms don't move its due date. The open balance is read from those orders' `summary.pending_difference` (current total minus captured payments, plus refunds), never stored; capturing the payment is how a merchant marks an invoice paid *(verify, integration spec: when the ERP owns receivables, the balance comes in through `data-sync`)*.
  - Settlement: `settled_at` marks orders with nothing left to pay, or canceled, and balances read only unsettled ones. Payment events (capture, refund) and order events (cancel, edit, claim, exchange, return) re-check it, and a daily job re-checks every settled order (`COMPANY_NET_TERMS_RECONCILE`); its cost grows with order history.
  - Checkout with pay by invoice: `net_terms_required` without `active` terms, then `net_terms_overdue` while any order is past due and unpaid, then `credit_limit_exceeded` over the limit, with no limit, or in another currency. The checks run in the validate hook and again under a per-company lock once the order exists, where a refusal rolls back the order. Removing net terms or changing their currency is refused while money is owed (`net_terms_open_invoices`).
  - `sales_rep_assignment`: `user_id` (admin user), `company_id`. Unique on the pair.
- **Customer group:** created with the company and named after it. Group names are unique in Medusa, so a taken name gets a suffix ("Northwind Supply (2)"). Renaming the company renames the group.
- **Links:** `company` 1:1 `customer_group` and `employee` n:1 `customer` are columns (`company.customer_group_id`, `employee.customer_id`) with read-only links, so the database enforces one company per customer group and one active company per customer. `company` 1:n `cart` and `company` 1:n `order` are link tables. `company_address.company_id` is a plain column.
- **Hooks:**
  - `createCartWorkflow.hooks.cartCreated`: link the cart to the signed-in customer's company. Ignore any client value.
  - `transferCartCustomerWorkflow.hooks.validate`: refuse a transfer to a customer in a different company.
  - `completeCartWorkflow.hooks.validate`: spending limit check (with `approval`, see checkout flow).
  - `deleteCustomersWorkflow.hooks.customersDeleted`: mark the employee removed and drop links.
- **Employee lock:** role changes and removals hold a per-company lock so the last-owner rule can't be raced. Medusa's default lock provider is in-process; production with several API instances or a worker needs the Redis locking provider *(verify, runtime config ticket)*.
- **Subscribers:** `order.placed` links the order to the cart's company. Idempotent: linking twice is a no-op.
- **Contract:** The `Companies` operations in [`specs/openapi/`](specs/openapi/) (path files in `company/`) are the source of truth for the Phase 1 routes, permissions, and error codes. Event schemas are in [`specs/events/`](specs/events/).
- **Routes (store, Phase 1):**
  - `POST /store/companies` (signup: customer, company, first owner)
  - `GET /store/companies/me`, `POST /store/companies/me`, `GET /store/companies/me/membership` (the caller's role and effective permissions)
  - `GET|POST /store/companies/me/addresses`, `POST|DELETE /store/companies/me/addresses/:id`
  - `GET /store/companies/me/employees`, `POST|DELETE /store/companies/me/employees/:id`
  - `/me` resolves the company from the signed-in customer, so there is no company ID to tamper with.
- **Routes (admin, Phase 1):** `GET|POST /admin/companies`, `GET|POST|DELETE /admin/companies/:id`, and addresses and employees under `/admin/companies/:id/...`. Approval and suspension are status changes on `POST /admin/companies/:id`, not separate routes. Employees are added from existing customers by `customer_id`. `GET|POST|DELETE /admin/companies/:id/credit` sets net terms and the credit limit, and `GET /admin/companies/:id/credit/balance` reads the open balance and outstanding invoices, both in the `company_credit` access area.
- **Routes (later):** `POST /store/companies/me/invites`, `POST /store/company-invites/accept`, `POST /store/companies/me/identity-token`, and admin invites. Each gets its spec before it is built.
- **Sales rep ordering (admin API):** `GET /admin/sales-reps/me/companies` lists the companies assigned to the signed-in user. `POST /admin/companies/:id/draft-orders` creates a draft order for a chosen employee of that company, so the company's customer group prices and terms apply, then follows the native draft order flow to an order. Every action checks the assignment. Merchant users without an assignment use the native draft order routes.
- **Buyer identity token:** a short-lived signed JWT (EdDSA) for connected services. Claims: `sub` (customer ID), `company_id`, `role`, `tenant` (`TENANT_ID`), `iat`, `exp` (`buyer_token.ttl_minutes`). Public keys at `GET /store/identity/jwks`, with `kid` so keys rotate with overlap. The private key comes from `BUYER_TOKEN_SIGNING_KEY`.
- **Events:** Phase 1: `company.created`, `company.updated`, `company.deleted`, `company.approved`, `employee.created`, `employee.updated`, `employee.removed`, `company-credit.updated`. Later: `company-invite.created`, `company-invite.accepted`. Address changes emit no event in Phase 1.
- **Admin:** Companies list and detail pages (employees, addresses, limits, overrides). A widget on the customer detail page showing the company.

### `catalog-rules`
- **Model:** `product_quantity_rule`: `product_id` (unique among rows not deleted) and the same fields as `quantity_rule`; every variant of the product without its own rule follows it, each variant counted on its own. `quantity_rule`: `variant_id` (unique among rows not deleted), `sold_by` (`unit`, `case`), `min_quantity` (int, in units, a multiple of `increment`), `increment` (int, in units: the case size when sold by the case). Cart quantities stay in units.
- Brand, case pack, and category path on products are placed here once the kickoff decision is made *(verify, kickoff)*.
- **Links:** none. `variant_id` and `product_id` are plain columns; the storefront reads rules through `GET /store/quantity-rules`, because Medusa's store product routes only allow their own list of fields.
- **Checks (quantity rules):** Medusa allows one handler per workflow hook, so the company plugin owns the `validate` hooks on `createCartWorkflow`, `addToCartWorkflow`, `updateLineItemInCartWorkflow` and `completeCartWorkflow`, and runs the checks other plugins register with `registerCartItemsCheck` (the approval lock, quantity rules). A violation throws a `MedusaError` with `quantity_below_minimum` or `quantity_not_in_increment`. Quick order ends in `addToCartWorkflow`, so it gets the same checks. Merchant edits to a quote are not checked: the merchant may override the rules for one deal.
- **Middleware (gated catalog):** on `/store/products*`, `/store/product-variants*`, `/store/product-categories*`, `/store/collections*`, `/store/product-attributes*`, `/store/search` and `/store/quantity-rules`, read `catalog.visibility`. Only an approved buyer passes: a signed-in customer who is an active employee of an active company. Customer sign-up is open, so any other account (no company, an invited employee, a pending or suspended company) is treated as a guest.
  - `login_to_view` with no customer session returns 401.
  - `login_to_see_prices` with no customer session removes every price from the response body (`calculated_price`, `prices`, `price_set`, `price_tiers`, and the search index's `min_price_*`, `max_price_*`, `original_price_*`, `on_sale_*` fields and facets). A search that filters or sorts on an indexed price returns 400, so a guest can't narrow a price down.
  - With either setting, `/store/carts*` returns 401 to a guest: a cart shows prices.
- **Middleware (catalog-only):** with `catalog.mode` set to `catalog_only`, `/store/carts*`, `/store/payment-collections*` and `/store/quotes*` return 403 with code `catalog_only`, for everyone. Catalog, prices, and stock still arrive through `data-sync`.
- The storefront reads both settings from `GET /store/b2b-settings` to hide prices, add to cart, the cart and checkout, and under `login_to_view` sends guests from the store, product, category and cart pages to sign in. CMS pages and the account stay open. It only hides; the middleware enforces.
- **Price tiers:** quantity breaks per variant, stored as native price list prices with `min_quantity` and `max_quantity` (no model of our own), so carts price them natively and the price list's customer groups and dates decide who gets them. Not on the variant's own price set: Medusa's product price editor replaces every price in it on save. `GET /store/products/:id/price-tiers?region_id=` works the tiers out with the cart's pricing context (region, customer groups, quantity), so it shows what the cart charges.
- **Routes:** `GET|POST|DELETE /admin/product-variants/:id/quantity-rule` and `GET|POST|DELETE /admin/products/:id/quantity-rule` (in the `products` access area), `GET /store/quantity-rules?variant_id=`, `GET|POST /admin/product-variants/:id/price-tiers` (in the `price_lists` access area), `GET /store/products/:id/price-tiers`. A batch route for many variants is still to come.
- **Events:** none yet.
- **Admin:** widgets on the variant page (order quantities, price tiers), editing in focus modals.

### `approval`
- **Models:**
  - `approval_request`: `cart_id`, `company_id`, `status` (`pending`, `approved`, `rejected`, `invalidated`, `expired`), `reasons` (json: which policies triggered), `required_approvals` (int), `cart_snapshot_hash` (text, covers the cart's customer too), `cart_total` (bigNumber), `currency_code`, `requested_by` (employee ID), `expires_at`.
  - `approval_decision`: `approval_request_id`, `employee_id`, `decision` (`approved`, `rejected`), `note`.
- **Links:** `approval_request` n:1 `cart`. `approval_request` n:1 `order` once placed (audit trail).
- **Hooks (cart lock):** a cart items check registered with the company plugin's `registerCartItemsCheck` (adding and updating lines, ADR 0024), and `validate` on `updateCartWorkflow`, `updateCartPromotionsWorkflow`, `addShippingMethodToCartWorkflow`, `transferCartCustomerWorkflow`, `refreshPaymentCollectionForCartWorkflow`. `deleteLineItemsWorkflow` has no hooks in 2.21.2, so `DELETE /store/carts/:id/line-items/:line_id` gets route middleware instead. `transferCartCustomerWorkflow` is refused while a request is pending or approved, so another employee can't complete the cart on someone else's approval.
- **Hook (enforcement):** `completeCartWorkflow.hooks.validate` refuses the cart unless no policy applies or an `approved` request matches the current snapshot.
- **Hook (invalidation):** `updateCartWorkflow.hooks.cartUpdated` and a subscriber on `cart.updated` mark an `approved` request `invalidated` if the snapshot hash changed.
- **Routes (store):** `GET /store/carts/:id/b2b-status` (approval needed and why, request status, spending remaining, blocking reason codes; see [0008](adr/0008-business-rules-in-the-backend.md)), `POST /store/carts/:id/approval-requests`, `GET /store/approval-requests` (company-scoped, filter by status), `GET /store/approval-requests/:id`, `POST /store/approval-requests/:id/decisions`.
- **Routes (admin):** `GET /admin/approval-requests`, `GET /admin/approval-requests/:id`.
- **Events:** `approval-request.created`, `approval-request.approved`, `approval-request.rejected`, `approval-request.invalidated`, `approval-request.expired`.
- **Jobs:** expire pending requests past `expires_at`.
- **Admin:** an approvals list (read-only in Phase 1) and a widget on the order page showing who approved.

### `quote`
- **Models:**
  - `quote`: `company_id`, `customer_id`, `draft_order_id`, `order_change_id`, `cart_id` (source), `status` (`pending_merchant`, `pending_customer`, `accepted`, `customer_rejected`, `merchant_rejected`, `expired`), `expires_at`, `accepted_at`.
  - `quote_message`: `quote_id`, `admin_id` or `customer_id` (the author), `text`, `item_id` (nullable).
- **Links:** `quote` 1:1 `order` (the draft order, then the placed order), `quote` n:1 `cart`, `quote` n:1 `customer`. Defined as read-only links with `defineLink(..., { readOnly: true })`, using the ID fields on `quote`, so no link tables. This replaces the starter's `setCustomLink`.
- **Native workflows used:** `createOrdersWorkflow` with `is_draft_order: true`, `beginOrderEditOrderWorkflow`, the order edit item workflows (through the native admin routes), `requestOrderEditRequestWorkflow`, `confirmDraftOrderEditWorkflow`, `convertDraftOrderWorkflow`.
- **Routes (store):** `POST /store/quotes` (from a cart), `GET /store/quotes`, `GET /store/quotes/:id`, `GET /store/quotes/:id/preview`, `POST /store/quotes/:id/accept`, `POST /store/quotes/:id/reject`, `POST /store/quotes/:id/request-changes`, `POST /store/quotes/:id/messages`.
- **Routes (admin):** `GET /admin/quotes`, `GET /admin/quotes/:id`, `POST /admin/quotes/:id/send`, `POST /admin/quotes/:id/reject`, `POST /admin/quotes/:id/messages`. Line edits use the native `/admin/order-edits/...` routes.
- **Events:** `quote.requested`, `quote.sent`, `quote.changes-requested`, `quote.accepted`, `quote.rejected`, `quote.expired`, `quote-message.created`.
- **Jobs:** expire quotes past `expires_at`.
- **Admin:** Quotes list and detail (edit lines through native order edits, send, reject, messages).

### `quick-order`
- **Models:** none. The CSV is parsed in the request and its row report returned; nothing is stored.
- **Routes (store):** `POST /store/carts/:id/line-items/bulk`, `POST /store/quick-order/lookup` (SKUs to variants with price and availability), `POST /store/quick-order/csv` (the same lookup from a CSV's text), `POST /store/orders/:id/reorder`.
- Everything ends in native `addToCartWorkflow`, so pricing, inventory, and the approval lock apply.
- **Events:** none in Phase 1.

### `saved-carts`
- **Model:** `saved_cart` (`cart_id` unique, `customer_id`, `company_id` nullable, `name`, `shared`). The cart itself stays a native cart.
- **Routes (store):** `GET|POST /store/saved-carts`, `GET|POST|DELETE /store/saved-carts/:id`, `POST /store/saved-carts/:id/line-items`, `POST /store/saved-carts/:id/copy`.
- Sharing makes it visible to active employees of the owner's company; colleagues with `shop` add to it and copy it into their own cart. Only the owner checks out the saved cart itself.
- **Events:** none.

### `webhooks`
- **Models:**
  - `webhook_subscription`: `url`, `secret` (encrypted at rest *(verify, encryption approach)*), `event_types` (text array), `status` (`active`, `paused`, `disabled`), `consecutive_failures` (int), `api_version`.
  - `webhook_delivery`: `subscription_id`, `event_id`, `event_type`, `payload` (json), `status` (`pending`, `succeeded`, `failed`, `dead`), `attempts`, `next_attempt_at`, `last_status_code`, `last_error`.
- **Subscribers:** one wildcard-style subscriber per published event type that writes `webhook_delivery` rows.
- **Jobs:** a scheduled sender that picks due deliveries, and a cleanup job for old successful deliveries.
- **Routes (admin):** `GET|POST /admin/webhooks`, `GET|POST|DELETE /admin/webhooks/:id`, `POST /admin/webhooks/:id/rotate-secret`, `GET /admin/webhooks/:id/deliveries`, `POST /admin/webhook-deliveries/:id/redeliver`.
- **Events:** `webhook-subscription.paused`.
- **Admin:** Webhooks settings page with delivery log.

### `data-sync`
- **Auth:** machine callers use a native admin secret API key, sent with HTTP Basic. No custom auth.
- **Models:**
  - `source_reference`: `entity_type` (`product`, `variant`, `customer_group`; `price_list` once price lists sync), `source_system`, `source_id`, `entity_id`, `content_hash`, `synced_at`. Unique on (`entity_type`, `source_system`, `source_id`).
  - `sync_request`: `idempotency_key` (unique), `request_hash`, `status` (`processing`, `completed`), `result` (json), `expires_at` (`data_sync.idempotency_ttl_hours`). The same key and body returns the stored result. The same key with a different body returns 409.
- **Routes (admin, inbound):** `POST /admin/data-sync/products`, `POST /admin/data-sync/prices`, `POST /admin/data-sync/customer-groups`, `POST /admin/data-sync/inventory-levels`. Each takes up to `data_sync.max_batch_items` items keyed by `source_system` and `source_id`, and returns one result per item: `created`, `updated`, `unchanged` (same `content_hash`), or `failed` with an error code.
- Updates find the existing record through `source_reference`, so product and variant IDs never change, and nothing is deleted and recreated.
- **Native workflows used:** `batchProductsWorkflow`, `upsertVariantPricesWorkflow`, `batchPriceListPricesWorkflow`, `createCustomerGroupsWorkflow`, `linkCustomersToCustomerGroupWorkflow`, `batchInventoryItemLevelsWorkflow`. Native batches run all or nothing, so a failed chunk is retried item by item to give per-item results *(verify)*.
- Stock writes set `stocked_quantity` on inventory levels. Reservations stay ours (see Inventory and reservations).
- **Routes (admin, full sync):** `GET /admin/data-sync/export/:entity?updated_after=&cursor=&limit=`, cursor-paged on (`updated_at`, `id`). Deleted records come back as tombstones, so a connected service can rebuild a tenant from nothing.
- **Routes (admin, reconciliation):** `GET /admin/data-sync/reconciliation`: per entity type, record counts by source system, items that failed in the window, and outbound deliveries in `failed` or `dead` (read through an export of `webhooks`).
- **Events:** `data-sync.batch-completed` (counts only, no records).
- **Admin:** a Data sync page with recent batches, failures, and the reconciliation report.
- The demo tenant's test catalog loads through these routes (`apps/api/src/scripts`), so the import path is tested on every reload.

### `waylo-pay`
- **Module:** a payment provider (`AbstractPaymentProvider`) with `initiatePayment`, `updatePayment`, `deletePayment`, `authorizePayment`, `capturePayment`, `refundPayment`, `retrievePayment`, `cancelPayment`, `getPaymentStatus`, `getWebhookActionAndData`, plus `createAccountHolder`, `updateAccountHolder`, `deleteAccountHolder`, `listPaymentMethods`, `savePaymentMethod`, `deletePaymentMethod`.
- **Routes (store):** `GET /store/payment-methods`, `DELETE /store/payment-methods/:id` (no native store route exists), `POST /store/orders/:id/payment-sessions/:session_id/authorize` (pay for a quoted order, see quote flow).
- **Webhook in:** native `POST /hooks/payment/<identifier>_<id>`. Card and ACH register `/hooks/payment/card_waylo-pay` with Authorize.net.
- **Module (`wayloPay`):** `waylo_pay_webhook_event`: `provider`, `notification_id` (unique), `event_type`, `transaction_id`. One row per Authorize.net notification; a repeat is a no-op once Medusa has recorded the payment.
- **Card and ACH (built):** `pp_card_waylo-pay` and `pp_ach_waylo-pay` call Authorize.net from the plugin, behind a gateway interface ([0026](adr/0026-card-and-ach-through-authorize-net.md), calls and *(verify)* list in `integrations/authorize-net/README.md`).
- **Events:** none of its own. Core emits `payment.captured` and `payment.refunded`.

### `product-attributes`
- **Models:** `product_attribute`: `handle` (unique among rows not deleted, can't change), `label`, `type` (`text`, `number`, `boolean`, `select`, `multi_select`, can't change), `unit` (number only), `is_filterable`, `is_visible`, `rank`. `product_attribute_option`: `value` (unique per attribute), `rank`. `product_attribute_value`: `product_id`, the attribute, and one of `text_value`, `number_value` (bigNumber), `boolean_value`, `option_ids` (text array); one per product and attribute. Product level only; variant values are not built.
- **Links:** `product_id` is a plain column with a read-only link from product (`product.product_attribute_values`), which the search index reads.
- **Search:** filterable values are one keyword array field on the product index, `attribute_values`, with entries `<handle>:<value>` (option text, the number, `true`/`false`). One field keeps the index schema fixed, so merchants add attributes without a rebuild. Values re-index on `product.attribute-values-updated`, `product-attribute.updated` (fields or options) and `product-attribute.deleted`. Selections across attribute groups combine with OR, as option values do *(verify the facet semantics wanted)*.
- **Routes:** admin `GET|POST /admin/product-attributes`, `GET|POST|DELETE /admin/product-attributes/:id`, `POST /admin/product-attributes/:id/options`, `POST|DELETE /admin/product-attributes/:id/options/:option_id` (`settings_product_attributes` area), `GET|POST /admin/products/:id/attribute-values` (`products` area). Store `GET /store/product-attributes` (filterable attributes with options) and `GET /store/products/:id/attribute-values` (visible values of a published product in the key's sales channels).
- **Events:** `product-attribute.created`, `product-attribute.updated`, `product-attribute.deleted`, `product.attribute-values-updated`.
- **Admin:** Settings > Product Attributes, and an Attributes section on the product page.

### `tax`
- **Module:** a tax provider (`ITaxProvider`: `getIdentifier`, `getTaxLines(itemLines, shippingLines, context)`), registered under `@medusajs/medusa/tax` and selected per tax region. A developer replaces it by registering another provider on the region. Nothing else references it.
- **Model:** `tax_rule`: `tax_region_id`, `name`, `code` (required: tax lines need one), `method` (`percentage`, `flat`, `per_unit`, `volume`, `per_measure`), `rate` (percentage), `amount` (bigNumber, flat, per-unit and per-measure), `currency_code` (amount methods), `volume_tiers` (json: `min_quantity` and per-unit `amount`), `measure` (`weight` or `volume`) and `measure_quantity` (grams or millilitres the amount is charged for, per-measure), `applies_to` (json: product types, categories, tags, or all; per-measure rules can also list `product_ids`), `priority` (order only, no compounding). Every matching rule becomes its own tax line, so one line item can carry several taxes.
- **Rate-only tax lines.** Native tax lines carry a `rate`, not an amount (checked in 2.21.2 `TaxLineDTO`). Flat, per-unit, and volume taxes are turned into an effective rate for the line: `tax amount ÷ line subtotal × 100`. Carts store the rate as a single-precision `real` and Medusa doesn't round, so a converted tax is exact once rounded to cents up to about 50,000 per tax line (unit tests in `plugins/tax`). Still to check against Waylo's own test cases *(verify, Waylo tax rules and rounding)*.
- `variant_measure` (same module): a variant's `net_weight` (grams) and `net_volume` (millilitres), both optional, one row per variant, `variant_id` with a read-only link to the product variant. A per-measure rule charges `net content × quantity ÷ measure_quantity × amount`, rounded half up to the currency's minor unit, and skips variants without that net content. The provider resolves each item's variant from the cart or order line item, or takes it as is for storefront prices.
- Volume is built as quantity tiers: the tier the line's quantity reaches prices every unit. Whether Waylo's volume means liquid volume as well comes from Waylo's tax rules *(verify)*.
- **Provider access:** the preset registers the tax module with the `query` dependency, which is how the provider reads rules, tax regions and product categories and tags from inside the tax module's container.
- **Routes (admin):** `GET|POST /admin/tax-rules`, `GET|POST|DELETE /admin/tax-rules/:id`, `GET /admin/tax-rule-products` (products with a net weight or volume, for the rule form), `GET|POST|DELETE /admin/product-variants/:id/net-content` (products access area).
- **Events:** none.
- **Admin:** a Tax rules page per tax region, and a Net content card on the variant page.

### `invoices`
- **Models:** `invoice` (`order_id` unique, `display_number` unique, `number` as printed, `status` `latest` or `stale`, `file_id`, `issued_at`, `generated_at`) and `invoice_settings` (one row: seller name, address, tax ID, email, phone, logo file, number prefix, next number, notes).
- **Numbering:** the next number is the higher of the configured next number and the highest issued plus one, read and inserted under one store-wide lock, with nothing that can fail after the insert. Numbers are gap-free and never reused; regenerating keeps the number and invoice date.
- **Generation:** `order.placed` issues the invoice (skips orders that have one). Order edits, returns received, claims, exchanges and `order.updated` mark it `stale`, then regenerate the PDF. Built with pdfmake from a plain document model (`build-invoice-document.ts`), stored as a private file through the file module. Buyer company and PO number come from the order; the due date from the company plugin's net terms.
- **Routes (admin):** `GET|POST /admin/orders/:id/invoice`, `GET /admin/orders/:id/invoice/pdf` (`orders` area), `GET|POST /admin/invoice-settings` (`settings_invoices`).
- **Routes (store):** `GET /store/orders/:id/invoice`, `GET /store/orders/:id/invoice/pdf`: the customer who placed the order, or a colleague with `view_company_orders`; anyone else gets 404.
- **Events:** `invoice.issued`.
- **Admin:** an Invoice card on the order page (download, regenerate) and Settings > Invoices.

### Shared packages
- **`preset`:** `withWayloCommerce(config, { addons })` merges into the developer's `medusa-config.ts`. It registers the core plugins, the `waylo-pay` and `tax` providers, the Redis modules from Production runtime when `REDIS_URL` is set, and `workerMode`. Core plugins are exact-version dependencies of the preset.
- **`storefront-sdk`:** the store API client, generated from `specs/openapi` on every release, plus hooks for cart, quote, checkout, quick order, and company. Business logic lives here, not in page components, so a developer can replace every page and keep the behavior.
- **`ai-slots`:** one component per placement. Each slot sends context (page type, placement, product, category, search query, cart, locale, buyer identity token), receives product IDs and content references, loads prices and stock through `storefront-sdk` so a buyer only sees their own prices, and reports shopper events. Search and category grids render on the server. Rails load after the page with a placeholder and a time limit, and never block it. No Waylo AI key shows a setup screen. A failing key shows an error state and alerts the merchant. Built and tested against an in-repo mock client (`@waylo-commerce/ai-slots/mock`) until Waylo's mock package is available. Recommendation rails load in the browser after the page; server-rendered search and category grids from Waylo AI are not built yet.

## Settings catalogue
All B2B rules are tenant settings with defaults. Company-level overrides are allowed where marked.

| Key | Type | Default | Company override | Read by |
|---|---|---|---|---|
| `company.signup_requires_approval` | boolean | `false` | no | `company` |
| `company.default_role` | `admin` \| `buyer` \| `viewer` | `buyer` | yes | `company` |
| `company.role_permissions` | map of `admin`, `buyer`, `viewer` to permission lists. `owner` always has every permission and is not in the map, so no setting can lock a company out | `admin`: `manage_company`, `manage_employees`, `approve`, `view_company_orders`, `view_company_quotes`, `shop`. `buyer`: `shop`. `viewer`: `view_company_orders`, `view_company_quotes` | yes, per role: a company override replaces the list for each role it names | `company`, `approval`, `quote` |
| `company.invite_ttl_hours` | integer | `168` | no | `company` |
| `spending.default_period` | `none` \| `daily` \| `weekly` \| `monthly` \| `quarterly` \| `yearly` | `monthly` | yes | `company` |
| `spending.week_starts_on` | `monday` \| `sunday` | `monday` | no | `company` |
| `spending.timezone` | IANA zone | `America/New_York` *(verify)* | no | `company` |
| `spending.over_limit_action` | `block` \| `require_approval` | `require_approval` | yes | `company`, `approval` |
| `spending.require_limit_currency_match` | boolean | `false` | yes | `company` |
| `approval.enabled` | boolean | `false` | yes | `approval` |
| `approval.threshold_amount` | bigNumber per currency | none (every order) | yes | `approval` |
| `approval.required_approvals` | integer | `1` | yes | `approval` |
| `approval.request_ttl_hours` | integer | `72` | yes | `approval` |
| `approval.allow_self_approval` | boolean | `false` | yes | `approval` |
| `mcp.allow_writes` | boolean | `false` | no | `mcp` |
| `mcp.store_publishable_key` | publishable key or `null` | `null` (oldest active key) | no | `mcp` |
| `catalog.visibility` | `public` \| `login_to_see_prices` \| `login_to_view` | `public` | no | `catalog-rules` |
| `catalog.mode` | `commerce` \| `catalog_only` | `commerce` | no | `catalog-rules` |
| `credit.default_terms_days` | integer | `30` | yes | `company` |
| `credit.over_limit_action` | `block` \| `card_or_ach_only` | `block` | yes | `company`, `waylo-pay` |
| `buyer_token.ttl_minutes` | integer | `15` | no | `company` |
| `quote.enabled` | boolean | `true` | no | `quote` |
| `quote.validity_days` | integer | `30` | yes | `quote` |
| `quick_order.max_bulk_lines` | integer | `200` | no | `quick-order` |
| `quick_order.quantity_rule_violation` | `reject` \| `round_up` | `reject` | no | `quick-order` |
| `quick_order.csv_max_rows` | integer | `500` | no | `quick-order` |
| `quick_order.csv_max_bytes` | integer | `1048576` | no | `quick-order` |
| `payment.methods_enabled` | list of `card`, `ach`, `net_terms`, `po_number`, `invoice`, `check`, `cod` | `card`, `ach` | yes | `waylo-pay` |
| `payment.capture_timing.standard` | `on_authorize` \| `on_fulfillment` | `on_fulfillment` | no | `waylo-pay` |
| `payment.capture_timing.quoted` | same | *(verify, kickoff)* | no | `waylo-pay` |
| `payment.capture_timing.backordered` | same | *(verify, kickoff)* | no | `waylo-pay` |
| `payment.capture_timing.preorder` | same | *(verify, kickoff)* | no | `waylo-pay` |
| `webhooks.max_attempts` | integer | `12` | no | `webhooks` |
| `webhooks.pause_after_failures` | integer | `50` | no | `webhooks` |
| `data_sync.max_batch_items` | integer | `500` | no | `data-sync` |
| `data_sync.idempotency_ttl_hours` | integer | `24` | no | `data-sync` |
| `waylo_ai.key` | secret, write-only | none | no | `b2b-settings`, `ai-slots` |

## Tenant model
- One tenant is one Medusa deployment with its own Postgres database and its own Redis namespace. Medusa 2.21 has no multi-tenant support: there is one store per database and no `store_id` on records ([0009](adr/0009-one-tenant-one-database.md)).
- Isolation comes from the database, not from query filters. No code path ever holds two tenants' data.
- The same release runs for every tenant. Tenant differences are settings and data, never code branches.
- Several storefronts for one tenant use native sales channels and publishable API keys.
- Migrations run per tenant database as part of each release. Hosting, pooling, backups, and the add-a-tenant procedure are covered by the hosting and DevOps work.
- Logs, traces, and outbound webhooks carry the tenant ID, from a `TENANT_ID` env var set per deployment.
- Queue names, the locking namespace, and the cache prefix include the tenant ID. The workflow engine also writes keys and pub/sub channels without a prefix, so a prefix can't isolate tenants: each tenant gets its own Redis instance ([0009](adr/0009-one-tenant-one-database.md)).

## Production runtime
The Medusa defaults outside Medusa Cloud are in-memory: local event bus, in-memory workflow engine, in-memory locking. Setting `redisUrl` alone does not change that. When `REDIS_URL` is set, the preset registers:
- `@medusajs/event-bus-redis`
- `@medusajs/workflow-engine-redis`
- the Redis locking provider
- `@medusajs/caching` with the Redis provider

Each tenant runs a `server` instance and a `worker` instance (`workerMode`, or `MEDUSA_WORKER_MODE`: `shared`, `server`, `worker`). Subscribers, scheduled jobs, and queued workflow steps run on the worker. Local development uses `shared`. The preset registers all of this from env (`packages/preset/src/runtime.ts`); images and hosting are in [deployment.md](deployment.md).

## Configuration
Module registrations, switched on by env. The Redis modules come from the preset whenever `REDIS_URL` is set, local development included; the rest go in `apps/api/medusa-config.ts`:

| Registration | Options | Env vars |
|---|---|---|
| `@medusajs/medusa/event-bus-redis` | `redisUrl`, `queueName` (tenant-prefixed), `jobOptions.attempts`, backoff | `REDIS_URL`, `EVENTS_JOB_ATTEMPTS` |
| `@medusajs/medusa/workflow-engine-redis` | `redis.redisUrl`, `redis.queueName` and `redis.jobQueueName` (tenant-prefixed) | `REDIS_URL` |
| `@medusajs/medusa/locking` with `locking-redis` provider | `redisUrl`, `namespace` (tenant-prefixed) | `REDIS_URL` |
| `@medusajs/medusa/caching` with `caching-redis` provider | `redisUrl`, `prefix` (tenant-prefixed) | `REDIS_URL` |
| `@medusajs/medusa/payment` with `@waylo-commerce/waylo-pay` card and ACH providers (preset) | `api_login_id`, `transaction_key`, `signature_key`, `environment`, `ach_capture` | `AUTHORIZE_NET_API_LOGIN_ID`, `AUTHORIZE_NET_TRANSACTION_KEY`, `AUTHORIZE_NET_SIGNATURE_KEY`, `AUTHORIZE_NET_ENVIRONMENT`, `AUTHORIZE_NET_ACH_CAPTURE`; storefront `NEXT_PUBLIC_AUTHORIZE_NET_*` (public login id and client key) |
| `@medusajs/medusa/file` with `file-s3` | bucket, region, endpoint, keys | `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_FILE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` |
| `@medusajs/medusa/notification` with the chosen email provider | from address, API key | `EMAIL_FROM`, `EMAIL_API_KEY` |
| Plugins `@waylo-commerce/*` | per plugin | `WEBHOOKS_ENCRYPTION_KEY`, `BUYER_TOKEN_SIGNING_KEY`, `COMPANY_ORDER_RECONCILE` (company order-link job, default on) |
| Project config | `workerMode` | `MEDUSA_WORKER_MODE`, `TENANT_ID` |

Every variable goes in `apps/api/.env.template`. Secrets come from the host's secret store in staging and production, never from committed files.

## Events and webhooks
**Internal events**
- Workflows emit with `emitEventStep`. Events are grouped and only released when the workflow succeeds. A failed or compensated workflow emits nothing.
- With the Redis event bus, a failed subscriber is retried only if `attempts` is set. We set it in the module's job options. Retries rerun only the subscribers that failed, so delivery is at least once and every subscriber must be idempotent.
- Plugin events follow `conventions/events.md`: `<entity>.<action>`, IDs only in the payload, a versioned schema in `specs/events/` before the first emit.
- Core events we rely on include `order.placed`, `order.canceled`, `order.updated`, `order-edit.confirmed`, `order.fulfillment_created`, `shipment.created`, `payment.captured`, `payment.refunded`, `customer.*`, and `reservation-item.*`. Draft order conversion emits `order.placed`.
- Subscribers do little work: read current state, write, or enqueue. Anything slow or external goes through a workflow with retries or a job.

**Outbound webhooks**
- Medusa 2.21 has no outbound webhooks, so the `webhooks` plugin provides them.
- A subscriber turns each subscribed event into a delivery record in Postgres, then a queued job sends it. The send is not in the subscriber, so a slow receiver can't hold up the event bus.
- Each subscription has its own URL, secret, and event types. Deliveries are signed, carry an event ID and a schema version, and retry with backoff. A subscription is paused after repeated failure. Every attempt is logged.
- The full design (signature format, retry schedule, full-sync endpoint) is decided in its own ADR with the contract setup work.

## Inventory and reservations
- Native Inventory module: an inventory item per variant, an inventory level per stock location (stocked, reserved, incoming, available), and reservation items per line item.
- Availability for a cart only counts stock locations linked to the cart's sales channel.
- `manage_inventory` and `allow_backorder` on the variant decide whether an item is checked and reserved.
- **Reserved:** when `completeCartWorkflow` places the order, under a lock on the inventory items. Also when a draft order (and so an accepted quote) is converted through `convertDraftOrderWorkflow`. Creating a draft order does not reserve.
- **Released or consumed:** order cancel deletes reservations. Creating a fulfillment consumes them and decrements stock. Cancelling a fulfillment restores them. Confirming an order edit re-reserves the edited lines. Receiving a return adjusts stock.
- Quotes hold no stock while open. Stock is checked again on acceptance.
- Backorders and preorders use `allow_backorder`. Their payment timing is below.
- Stock from an external system is written to `stocked_quantity` through the native `POST /admin/inventory-items/location-levels/batch` with a secret API key, never computed at request time. Only Waylo Commerce's own orders reserve. Writes leave reservations alone ([0025](adr/0025-external-stock-and-reservations.md)).
- Parallel checkouts for the last unit place one order: `completeCartWorkflow` checks and reserves under a lock on the inventory items (`store-inventory-reservations.spec.ts`).
- Approval requests hold no stock either. A cart that waits for approval can fail on stock at completion. The buyer sees the stock error and the approval stays valid only if the cart is unchanged.

## Payment flow through Waylo Pay
- Waylo Pay is the only payment path. The `waylo-pay` plugin is a Medusa payment provider module (`AbstractPaymentProvider`) registered in the payment module's options and enabled per region ([0010](adr/0010-payments-through-waylo-pay.md)). Until a Waylo Pay service exists, card and ACH call Authorize.net from the plugin behind a gateway interface ([0026](adr/0026-card-and-ach-through-authorize-net.md)).
- Checkout: the storefront tokenizes card or bank details in the browser with Accept.js and creates the payment session with only the nonce (`Waylo Pay` tag in the store spec). Card details never reach Medusa. `completeCartWorkflow` creates the order and reserves inventory first, then authorizes the session as its last step (Medusa does this to limit compensation after a payment). If authorization fails, the order and reservations are compensated. If a later step fails, the core compensation step cancels or refunds the payment. A transaction held for fraud review returns `pending_authorization`: the order is placed without a payment, and the `fraud.approved` webhook authorizes it.
- Capture: on fulfillment for standard orders, from the admin or a fulfillment subscriber. Card captures once per authorization (a smaller amount is a partial capture). ACH is captured at authorization unless `AUTHORIZE_NET_ACH_CAPTURE=deferred`.
- Refunds: settled transactions are refunded; before settlement a full refund voids and a partial one is refused.
- Inbound webhooks arrive at `/hooks/payment/card_waylo-pay`. `getWebhookActionAndData` checks the signature, dedupes the `notificationId`, and maps the transaction's current state to authorized, captured, canceled or failed. Medusa processes them with retries.
- Saved payment methods use the provider's account holder methods. There is no native store route for them, so the plugin adds one.
- Payment timing for quoted, backordered, and preorder orders is not decided yet *(verify, kickoff decision)*. Options: authorize at order and capture at shipment, or a pay-later session that returns `pending_authorization` and is settled by webhook.
- Net terms with a credit limit, PO number, pay by invoice, check, and COD are Phase 1. None are native. They are offline methods in `waylo-pay` that record the payment without processing it, and the credit limit and terms live on the company *(verify, settings keys)*. Pay by invoice is built: `pp_invoice_waylo-pay` authorizes without capturing, the company plugin's checkout hook allows it only with `active` net terms, and the PO number is the order's `metadata.po_number`. Invoices and open balances in the storefront come in a later phase.

## Key flows

### Buyer checkout

```mermaid
sequenceDiagram
  participant B as Buyer (storefront)
  participant API as Store API
  participant CC as completeCartWorkflow
  participant CO as company plugin
  participant AP as approval plugin
  participant WP as Waylo Pay
  B->>API: POST /store/carts
  API->>CO: createCartWorkflow cartCreated hook
  CO-->>API: cart linked to buyer's company
  B->>API: add items, address, shipping
  API->>AP: validate hooks (lock check)
  B->>API: POST /store/payment-collections/:id/payment-sessions
  API->>WP: initiatePayment
  B->>API: POST /store/carts/:id/complete
  API->>CC: run
  CC->>CC: acquire lock on cart
  CC->>CO: validate hook: spending limit
  CC->>AP: validate hook: approval required and valid?
  CC->>CC: create order, reserve inventory
  CC->>WP: authorizePayment
  CC-->>API: order
  CC->>CC: release events (order.placed)
```

1. The buyer signs in. The storefront creates a cart. The `cartCreated` hook links the cart to the buyer's company from the session, never from the request.
2. Items are added through native or bulk routes. Company price lists apply through the company's customer group.
3. Each cart mutation runs the approval lock `validate` hooks. While a request is pending, every mutation fails with a clear error.
4. The storefront asks `GET /store/carts/:id/b2b-status` for approval and spending state to show hints. These are hints only.
5. The storefront creates a Waylo Pay payment session on the cart's payment collection.
6. `POST /store/carts/:id/complete` runs `completeCartWorkflow`, which takes a lock on the cart.
7. The `validate` hook runs our checks in order: buyer is an active employee of the cart's company, spending limit, approval policy. Any failure throws a `MedusaError` with a code the storefront can show.
8. Core validates payment sessions, creates the order, reserves inventory under an inventory lock, and authorizes the payment.
9. On success, events are released: `order.placed` and `reservation-item.created`. Our `order.placed` subscriber links the order to the company and attaches the approval request.

### Approval lifecycle

```mermaid
sequenceDiagram
  participant Bu as Buyer
  participant Ap as Approver (same company)
  participant API as Store API
  participant AP as approval plugin
  Bu->>API: POST /store/carts/:id/approval-requests
  API->>AP: evaluate policies, snapshot cart, create request (pending)
  AP-->>Ap: approval-request.created (email)
  Bu->>API: try to change cart
  API-->>Bu: 409 cart locked
  Ap->>API: POST /store/approval-requests/:id/decisions
  API->>AP: record decision, approve when count reached
  AP-->>Bu: approval-request.approved
  Bu->>API: change cart after approval
  API->>AP: cartUpdated hook: hash differs
  AP-->>Bu: approval-request.invalidated
```

1. The buyer requests approval. The workflow checks the buyer belongs to the cart's company and the cart has no open request.
2. Policies are evaluated from settings and company overrides: threshold, spending limit breach, required approvals. If none applies, the request is refused as not needed.
3. The snapshot hash covers the cart's customer, line items (variant, quantity, unit price), promotions, shipping method, and total. Stored with the request.
4. While `pending`, the lock hooks reject cart mutations.
5. An approver in the same company with the `approve` permission records a decision. Self-approval is off by default. One rejection rejects the request. Enough approvals mark it `approved`.
6. After approval the cart is unlocked. Any change that alters the hash marks the request `invalidated`. Completion then needs a new request.
7. Pending requests expire after `approval.request_ttl_hours`.

### Quote lifecycle

```mermaid
sequenceDiagram
  participant Bu as Buyer
  participant M as Merchant (admin)
  participant Q as quote plugin
  participant Core as Medusa core flows
  participant WP as Waylo Pay
  Bu->>Q: POST /store/quotes (cart)
  Q->>Core: createOrdersWorkflow (is_draft_order)
  Q->>Core: beginOrderEditOrderWorkflow
  Q-->>M: quote.requested
  M->>Core: /admin/order-edits/:id/... (prices, quantities)
  M->>Q: POST /admin/quotes/:id/send
  Q->>Core: requestOrderEditRequestWorkflow
  Q-->>Bu: quote.sent
  Bu->>Q: POST /store/quotes/:id/accept
  Q->>Core: confirmDraftOrderEditWorkflow (applies prices, payment collection)
  Q->>Core: convertDraftOrderWorkflow
  Core-->>Q: order.placed, inventory reserved
  Bu->>WP: pay (session on order's payment collection)
```

1. The buyer requests a quote from a cart. One workflow creates a draft order copied from the cart, begins an order edit (so one is always open), and creates the quote in `pending_merchant`. The source cart is left as it is; the quote's unique `cart_id` keeps it from checkout.
2. The merchant edits lines and prices on that edit through the native order edit routes, and messages the buyer. Those routes only work while the quote is `pending_merchant`; the routes that would bypass the quote or close its edit are always refused for a quote's draft order.
3. Send requests the edit (with or without changes) and moves the quote to `pending_customer`, with `expires_at` from settings.
4. The buyer previews the edit through `GET /store/quotes/:id/preview`. While `pending_merchant` it shows the order without the edit, so the buyer never sees unsent prices.
5. Accept runs one workflow: state check (not expired, `pending_customer`, buyer allowed), `confirmDraftOrderEditWorkflow` (applies the edit and creates or updates the payment collection, without reserving stock), `convertDraftOrderWorkflow` (lock, tax refresh, inventory reservation, `order.placed`), then mark the quote `accepted`.
6. Payment: confirming the edit creates or updates the order's payment collection (`createOrUpdateOrderPaymentCollectionWorkflow`), which the buyer pays on. The buyer creates a Waylo Pay session on it through core `POST /store/payment-collections/:id/payment-sessions`, which accepts any collection ID, an order's included. That route doesn't check who owns the collection, so we put an ownership middleware in front of it. Our store route then runs core `authorizePaymentSessionForOrderWorkflow` (core only exposes it on an admin route). Timing follows `payment.capture_timing.quoted`.
7. Reject (by either side) and expiry only change the quote's status. The edit stays open, so a buyer who rejected can still ask for changes and the merchant continues from the sent prices. Asking for changes clears `expires_at`; the job expires `pending_customer` and `customer_rejected` quotes past it.

### Outbound webhook delivery

```mermaid
sequenceDiagram
  participant WF as Workflow
  participant EB as Event bus (Redis)
  participant S as webhooks subscriber
  participant DB as Postgres
  participant J as Sender job (worker)
  participant R as Receiver
  WF->>EB: event released on success
  EB->>S: order.placed (event ID)
  S->>DB: insert delivery per matching subscription (unique on subscription + event ID)
  J->>DB: pick due deliveries
  J->>R: POST signed payload
  R-->>J: 2xx
  J->>DB: succeeded
  R-->>J: 5xx or timeout
  J->>DB: attempts+1, next_attempt_at with backoff
  J->>DB: after N failures: dead, subscription paused
```

1. A workflow succeeds and its events are released.
2. The subscriber finds active subscriptions for the event type and inserts one delivery each. A unique key on subscription and event ID makes retried subscribers harmless.
3. The sender job picks due deliveries in small batches, with a row lock so two workers don't send the same one.
4. The body has the event ID, type, schema version, timestamp, and the payload. A signature header covers the timestamp and body.
5. 2xx marks it `succeeded`. Anything else schedules a retry with exponential backoff.
6. After `webhooks.max_attempts`, the delivery is `dead`. After `webhooks.pause_after_failures` consecutive failures, the subscription is `paused` and the merchant is notified. Redeliver and resume are admin actions.

## Failure modes and idempotency

| Flow | Failure | Result |
|---|---|---|
| Checkout | Our `validate` hook throws | Nothing is created. The cart stays as is. The error code tells the storefront why |
| Checkout | Two completes for one cart at once | The cart lock (30s timeout, 2 min TTL) lets one through. The other waits, then sees the cart already completed and returns the order |
| Checkout | Stock runs out between cart and complete | Reservation fails, the workflow compensates (order removed, payment cancelled) |
| Checkout | Authorization fails | Order creation is compensated. Reservations are deleted. No event is released |
| Checkout | Order placed, company link subscriber fails | The subscriber retries (event bus `attempts`). Linking is idempotent. A reconcile job links any order with a company cart and no company link |
| Approval | Decision posted twice | One decision per approver per request (unique key). The second is rejected |
| Approval | Cart changed during approval | Pending: the change is rejected by the lock. Approved: the request is invalidated |
| Quote | Accept clicked twice | The state check passes once. The second call sees `accepted` and returns the order |
| Quote | Conversion fails (stock, tax) | Order edit confirmation and quote status are compensated. The quote stays `pending_customer` |
| Payment | Duplicate or out-of-order Waylo Pay webhook | A repeat is a no-op: authorizing returns the existing payment once `authorized_at` is set, and capturing returns early once `captured_at` is set. Card and ACH map captures Medusa started to `authorized`, never `captured`, so a repeat can't capture again, and repeats are skipped once the session shows the transaction. Still exercised in the sandbox |
| Payment | Webhook arrives before cart completion finishes | Core delays webhook processing (default 5s) and retries (default 3). The cart lock serialises the two paths |
| Events | Subscriber throws | Retried up to `attempts`, only the failed subscriber reruns. Every subscriber must be idempotent |
| Webhooks | Receiver down | Retries with backoff, then `dead`, then the subscription pauses. Nothing is lost: deliveries stay in Postgres |
| Any workflow | Worker restarts mid-workflow | Redis workflow engine persists executions. Workflows that set `store: true` and a `retentionTime` keep their history (this needs the Redis engine). Medusa's docs don't describe resuming after a crash, so a worker-kill test is part of the runtime config ticket |

## Security model
- **Store API:** every store request carries a publishable API key, which scopes it to sales channels. Customer routes need a customer session or bearer token.
- **Membership guard:** company-scoped store routes resolve the employee and company from the authenticated customer. There are no company IDs in store URLs (`/me`). Routes with another resource ID (approval request, quote, cart) load it and check its `company_id` against the caller's. Role checks read the employee's role in the database, never auth metadata.
- **Admin API:** admin users authenticate with email and password. Every admin user has full access in Phase 1, because Medusa's admin RBAC is Enterprise Edition ([0011](adr/0011-no-medusa-enterprise-features.md)).
- **Validation:** every route has a Zod schema. Unknown fields are rejected. Quantities are positive integers. Money comes from the server, never the client.
- **Payments:** card data never touches Medusa. Inbound payment webhooks are verified by the provider's `getWebhookActionAndData` before any action.
- **Outbound webhooks:** HMAC signature over timestamp and body with the subscription secret. Receivers reject old timestamps. Secrets are stored encrypted and shown once.
- **Secrets:** env vars only, listed in `.env.template`, loaded from the host's secret store. `JWT_SECRET` and `COOKIE_SECRET` are checked at boot.
- **Tenancy:** isolation by database. No cross-tenant credentials exist in a tenant deployment.

## Testing strategy

| Level | Command | Used for |
|---|---|---|
| Unit | `test:unit` | Pure helpers: spending period windows, currency checks, policy evaluation, snapshot hashing, quote state machine, webhook signing and backoff, settings default merging, CSV parsing |
| Module integration | `test:integration:modules` | Each plugin's module service against real Postgres: models, constraints, unique keys, soft delete |
| HTTP integration | `test:integration:http` | Routes and workflows end to end on a booted app with real Postgres: auth, membership guard, hooks, compensation |
| Smoke | CI end-to-end job | Storefront loads, a buyer completes checkout on the system payment provider |

Per plugin, the HTTP suite must cover:
- `company`: every store route rejects another company's caller; client `company_id` in metadata is ignored; signup compensates on failure.
- `approval`: completion refused without approval; each locked route returns the lock error (including delete line item); change after approval invalidates.
- `quote`: accept converts with reservation and `order.placed`; invalid transitions fail; cross-company access fails.
- `quick-order`: bad CSV rows reported; bad quantities rejected; locked cart rejected.
- `webhooks`: delivery created once per event under subscriber retry; signature verifies; pause after failures.
- `waylo-pay`: provider methods against a mock server in CI, against the sandbox in a manual job.

## Open questions
- Payment timing for quoted, backordered, and preorder orders *(verify, kickoff: payment timing rules)*.
- Card capture method: hosted fields or tokenisation *(verify, Waylo Pay API docs)*.
- Waylo Pay env var names and webhook signature scheme *(verify, Waylo Pay API docs)*.
- Whether brand moves from `metadata.brand` (a search facet today) to a product attribute *(verify, kickoff: product attributes)*.
- Quote workflow details: who can request, whether quotes need approval, validity *(verify, kickoff: quote workflow)*.
- Tax approach: fixed rates or a tax service, and tax exemption for companies *(verify, kickoff: tax rules)*.
- Net terms in Phase 1 or Phase 2 *(verify, kickoff: payment timing rules)*.
- Default spending timezone *(verify, kickoff: pilot launch region)*.
- CMS: Payload confirmation *(verify, kickoff: Payload)*.
- Encryption approach for stored webhook secrets *(verify, contract setup ADR)*.
- Source of truth for orders and stock when an ERP is connected *(verify, integration spec)*.
