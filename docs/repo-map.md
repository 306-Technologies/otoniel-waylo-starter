# Repo map

| Path | Package | What it is |
|---|---|---|
| `apps/api` | `@waylo-commerce/api` | Medusa backend and admin |
| `apps/web` | `@waylo-commerce/web` | TanStack Start storefront |
| `apps/cms` | `@waylo-commerce/cms` | Payload CMS, a Next.js app (admin at `/admin`) ([0015](adr/0015-payload-runs-as-its-own-app.md)) |
| `apps/docs` | `@waylo-commerce/docs` | Fumadocs site: guides and the API reference, built from `docs/specs/openapi` |
| `docker/` | (none) | Production images: `server.Dockerfile` (server and worker targets), `storefront.Dockerfile`, `cms.Dockerfile` ([deployment](deployment.md)) |
| `packages/types` | `@waylo-commerce/types` | Contracts shared by plugins, storefront, and admin |
| `packages/utils` | `@waylo-commerce/utils` | Shared runtime utilities, including UI date/time formatting |
| `packages/ui` | `@waylo-commerce/ui` | Storefront design tokens and theme presets ([0016](adr/0016-storefront-tokens-foundry.md)) |
| `packages/preset` | `@waylo-commerce/preset` | `withWayloCommerce()`: registers every core plugin |
| `packages/eslint-config` | `@waylo-commerce/eslint-config` | Shared ESLint config |
| `packages/typescript-config` | `@waylo-commerce/typescript-config` | Shared tsconfig bases |
| `plugins/b2b-settings` | `@waylo-commerce/b2b-settings` | Tenant B2B settings with typed defaults |
| `plugins/company` | `@waylo-commerce/company` | Companies, company addresses, and employees, with their customer, customer group, cart, and order links |
| `plugins/quote` | `@waylo-commerce/quote` | Buyer quotes over native draft orders and order edits, ported from the B2B Starter |
| `plugins/approval` | `@waylo-commerce/approval` | Company approval of carts before checkout: policy, cart lock, snapshot check, decisions |
| `plugins/access-control` | `@waylo-commerce/access-control` | Admin roles and per-area permissions for merchant staff, enforced on every admin route |
| `plugins/automation` | `@waylo-commerce/automation` | Event automations: signed webhooks, emails and Slack messages, with conditions, retries and a delivery log |
| `plugins/catalog-import` | `@waylo-commerce/import` | Product import from other platforms' exports or a mapped CSV, with preview and per-product report ([ADR 0022](adr/0022-import-from-other-platforms.md)) |
| `plugins/cms-sync` | `@waylo-commerce/cms-sync` | One-way sync of products, categories and collections to the Payload CMS ([ADR 0019](adr/0019-catalog-sync-from-medusa-to-payload.md)) |
| `plugins/mcp` | `@waylo-commerce/mcp` | MCP server at `POST /mcp/admin` and `/mcp/store` with OAuth sign-in for staff and buyers: search the API, call admin and store routes as the signed-in person ([ADR 0020](adr/0020-mcp-server-plugin.md), [ADR 0023](adr/0023-mcp-for-staff-and-buyers.md)) |
| `plugins/search` | `@waylo-commerce/search` | Typesense provider for Medusa's Search module; product and category search ([ADR 0021](adr/0021-typesense-search-provider.md)) |
| `plugins/tax` | `@waylo-commerce/tax` | Tax provider (`tp_rules_waylo`) and tax rules per tax region: percentage, flat, per-unit, volume and per-measure taxes, several on one line item; variant net content (`variant_measure`) |
| `plugins/product-attributes` | `@waylo-commerce/product-attributes` | Merchant-defined product attributes and options, per-product values, store specifications and the search index's `attribute_values` facet |
| `plugins/catalog-rules` | `@waylo-commerce/catalog-rules` | Quantity rules per product or variant (minimum quantity and increment, sold by the unit or the case), price tiers on native price lists, and the gated and catalog-only modes on store routes |
| `plugins/data-sync` | `@waylo-commerce/data-sync` | Inbound bulk APIs for products, variant prices, customer groups and stock from connected systems, keyed by source system ID, with a result per item |
| `plugins/invoices` | `@waylo-commerce/invoices` | Order invoice PDFs with gap-free numbering, generated on order placed and on order changes, stored through the file module; invoice settings, admin and buyer downloads |
| `plugins/waylo-pay` | `@waylo-commerce/waylo-pay` | Payment providers: card and ACH through Authorize.net (`pp_card_waylo-pay`, `pp_ach_waylo-pay`), and pay by invoice (`pp_invoice_waylo-pay`), authorized and captured in the admin when paid ([ADR 0010](adr/0010-payments-through-waylo-pay.md), [ADR 0026](adr/0026-card-and-ach-through-authorize-net.md)) |
| `plugins/quick-order` | `@waylo-commerce/quick-order` | Validated bulk add, SKU lookup, CSV upload and reorder from a past order ([ADR 0007](adr/0007-bulk-and-quick-order.md)) |
| `plugins/saved-carts` | `@waylo-commerce/saved-carts` | Named carts a buyer checks out later, shared with their company |
| `packages/create-waylo-commerce` | `create-waylo-commerce` | `npm create waylo-commerce@latest <folder>`: clones the repo and runs `pnpm waylo:setup`. Published to npm on its own, unscoped so `npm create` finds it |
| `packages/ai-slots` | `@waylo-commerce/ai-slots` | Waylo AI slot contracts (placements, context, render, events), the resolver and a mock client, consumed as source by the storefront |
| `plugins/*` | `@waylo-commerce/<name>` | Feature plugins |

Add a row here whenever you add a package or plugin.
