# Plugin shortlist

Medusa ecosystem packages for Phase 1. Status: proposed, pending review with Waylo. Updated 2026-10-20 to match the Phase 1 scope for tax, search, webhooks, net terms, and integrations.

Checked 2026-10-19 against Medusa 2.21.2, using:
- the npm registry for version, publish date, `license`, and peer ranges
- the package tarballs, to see whether a LICENSE file ships
- the GitHub API for last push, stars, and open issues
- docs.medusajs.com

"Peer OK" means the package's `@medusajs/*` peer range admits 2.21.2. "LICENSE file" means a licence text ships in the npm tarball. Without one, the licence rests on `package.json` alone.

2026-10-21: the repo moved to Medusa 2.22.0. The built-in packages below moved with it. Third-party peer ranges were not all rechecked. `@rokmohar/medusa-plugin-meilisearch` 2.3.1 declares `~2.21.1`, which does not admit 2.22.0. Recheck any third-party candidate on the current version before adopting it.

## Licence policy

| Class | Licences | Rule |
|---|---|---|
| Allowed | MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, 0BSD | May ship in `@waylo-commerce/*` packages and be installed by default |
| Banned | GPL, AGPL, LGPL, SSPL, BUSL, Commons Clause, any proprietary or "source available" licence, Medusa Enterprise Edition materials | Never in shipped packages or default config |
| Unknown | `UNLICENSED`, missing `license`, custom text | Treated as banned until someone reads the text and records a decision here |

- A package is judged on its `license` field and on the LICENSE file. If they disagree, the stricter one wins. If the file is missing, record that in the table.
- Services we only call over the network (Meilisearch server, SendGrid, Avalara) are judged on their terms of use, not this policy. Self-hosted servers must run their permissively licensed edition. The Meilisearch server is `MIT AND BUSL-1.1`: its Enterprise Edition features are BUSL, so we only use Community Edition features.
- `pnpm licences:check` (CI: Guardrails, `licences`) fails on banned and unknown licences in the production dependency tree of the workspace, and when [`dependency-licences.md`](dependency-licences.md) is stale. It reads each package's own `license` field. Reviewed exceptions live in `scripts/licence-exceptions.json`, each with a reason. A new exception is a policy decision and needs a maintainer's approval in the PR.
- When a dependency change adds packages, run `pnpm licences:write` and commit the updated list.
- The same check enforces [0011](adr/0011-no-medusa-enterprise-features.md): it fails if any workspace `package.json` depends on `@medusajs/rbac` or `@medusajs/auth-oidc` directly, or if `medusa-config.ts`, an `.env.template`, or plugin and API source registers them (including `@medusajs/medusa/rbac` and `@medusajs/medusa/auth-oidc`), uses `Modules.RBAC`, or turns on the RBAC flag (`MEDUSA_FF_RBAC` or `featureFlags: { rbac: true }`). Medusa exceptions are listed by exact package name, so a new `SEE LICENSE IN LICENSE` package from a Medusa upgrade fails CI until someone checks it against the Enterprise list.

## Licence warning: Medusa Enterprise Edition
- Since 2.19, the core `@medusajs/*` packages declare `"SEE LICENSE IN LICENSE"`. Up to 2.18.0 they declared MIT.
- The licence text: Enterprise Edition materials are proprietary and need a commercial agreement with Medusa. Everything else is MIT.
- In 2.21.2 the Enterprise materials are admin RBAC (`@medusajs/rbac`, `MEDUSA_FF_RBAC`) and OIDC single sign-on (`@medusajs/auth-oidc`, the admin SSO login).
- The licence states that enabling an Enterprise feature flag is a representation that you hold an agreement.
- Both packages are installed as dependencies of `@medusajs/medusa` whether we use them or not. We don't enable or register either ([0011](adr/0011-no-medusa-enterprise-features.md)).

## Medusa docs integrations are mostly tutorials
Apart from the built-in providers, the integrations on docs.medusajs.com are tutorials that we copy into our own code, not installable packages. Examples: Avalara, Algolia, Meilisearch, Resend, Mailchimp, Segment, ShipStation, Payload, Sanity, Strapi, Odoo, Sentry.

Copied tutorial code becomes ours: typed, tested, and owned like any other plugin code.

## Rationale by category
- **ERP and other merchant systems.** Commerce never connects to an ERP directly. ERP data comes in through the inbound data APIs (idempotent, bulk, keyed by source system ID) and changes go out through outbound webhooks. Connectors run outside this repo, so there are no ERP plugins here *(verify, integration spec)*. This also rules out the existing packages: no maintained Medusa v2 package exists for NetSuite, SAP Business One, Business Central, Acumatica, Epicor, or QuickBooks, and the Odoo and QuickBooks packages are 0.x, pinned to old Medusa versions, or have no public repo.
- **Tax.** Phase 1 needs percentage, flat, per-unit, and volume taxes, with several on one line item. Native tax rates only cover percentages, so we build our own tax provider in the `tax` plugin, driven by Waylo's rules and test cases. It must be replaceable, so a developer can swap in a tax service. `@u11d/medusa-avalara` is the only maintained v2 package for that, and it passed a load test on 2.21.2 (below). It is an optional swap-in, not the default.
- **Search.** Search and merchandising come from Waylo AI, with no fallback. Medusa 2.19+ has its own Search module with a Postgres provider and a store search route. We use it only for catalog listing, filtering, and SKU lookup, not as a replacement when the AI slots fail *(verify with Waylo)*. When `TYPESENSE_URL` is set, the engine behind it is Typesense, through our own provider ([0021](adr/0021-typesense-search-provider.md)), so Meilisearch is not needed.
- **Outbound webhooks.** Phase 1, not Phase 2: signed, versioned events with retries, many subscriptions per tenant, auto-pause, and a delivery log. Decide build or adopt before the events work starts (see Phase 1: decide now).
- **Net terms.** Phase 1: net terms with a credit limit, plus PO number, pay by invoice, check, and COD as offline methods. No package is worth depending on (see Phase 1: decide now).
- **Email.** Medusa's notification module has one built-in email provider, SendGrid. Templates live in our code, not in a plugin, so the provider is swappable. Resend or SMTP is a small provider built from the tutorial if Waylo prefers.
- **CMS.** Payload runs as its own app, `apps/cms` ([0015](adr/0015-payload-runs-as-its-own-app.md)). Sync between Medusa and the CMS is a contract decision, so we build it from the Medusa Payload tutorial rather than adopt a 0.x community sync.
- **Shipping.** Phase 1 uses manual fulfillment with flat or rule-based shipping options. No live-rate carrier package exists for v2 apart from v1-only or single-developer ones. ShipStation is built from the tutorial when live rates are needed.
- **Analytics and observability.** Built-in PostHog provider for commerce events. Tracing through Medusa's built-in `registerOtel`, exported as OpenTelemetry, with Sentry optional. No plugin needed for either.
- **Auth.** Email and password, and Google, are built in and MIT. Enterprise SSO through `@medusajs/auth-oidc` is proprietary, so it is our own OIDC provider when a merchant needs it.
- **B2B extras.** Companies, approvals, and quotes come from the MIT B2B Starter, ported into our plugins. Quantity pricing is native. Net terms, invoices, punchout, and feeds have no package worth depending on: each is 0.x, stale, unlicensed, or proprietary, so they are builds, with the best MIT package as reference.

## Use now (Phase 1): built-in

All 2.21.2, published 2026-09-28. Each package in this table declares MIT (checked per package on npm; core `@medusajs/medusa` declares `SEE LICENSE IN LICENSE`, see the warning above). Peer `@medusajs/framework@2.21.2`, maintained by Medusa in `github.com/medusajs/medusa`. They upgrade with the rest of Medusa.

| Need | Package | What it gives us | What we still build | Config |
|---|---|---|---|---|
| File storage | `@medusajs/file-s3` | Uploads to any S3-compatible store (AWS, R2, MinIO) | Nothing | File module provider. Options `file_url`, `access_key_id`, `secret_access_key`, `region`, `bucket`, optional `endpoint`, `prefix`. Env: `S3_FILE_URL`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_REGION`, `S3_BUCKET`, `S3_ENDPOINT` |
| Email | `@medusajs/notification-sendgrid` | Sends notifications through SendGrid, with dynamic templates | Subscribers and templates for each flow | Notification module provider with `channels: ["email"]`. Options `api_key`, `from`. Env: `SENDGRID_API_KEY`, `SENDGRID_FROM` |
| Product analytics | `@medusajs/analytics-posthog` | Server-side event tracking through the Analytics module | Which events to track | Analytics module provider. Options `posthogEventsKey`, `posthogHost`. Env: `POSTHOG_EVENTS_API_KEY`, `POSTHOG_HOST` |
| Buyer login | `@medusajs/auth-emailpass`, `@medusajs/auth-google` | Password login, Google OAuth | Company signup and invite workflows | Auth module providers. Google options `clientId`, `clientSecret`, `callbackUrl`. Env: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` |
| Event bus | `@medusajs/event-bus-redis` | BullMQ-backed events, retries per failed subscriber | Nothing | Module. Options `redisUrl`, `jobOptions` (set `attempts` and `backoff`). Env: `REDIS_URL` |
| Workflow engine | `@medusajs/workflow-engine-redis` | Durable workflows, retries, async steps across instances | Nothing | Module. Options `redis.redisUrl`. Env: `REDIS_URL` |
| Locking | `@medusajs/locking-redis` | Locks that work across instances (cart completion, inventory) | Nothing | Locking module provider. Options `redisUrl`, `namespace`. Env: `REDIS_URL` |
| Cache | `@medusajs/caching` with `@medusajs/caching-redis` | Shared cache | Nothing | Caching module provider. Options `redisUrl`, `ttl`, `prefix`. Core uses it only with `MEDUSA_FF_CACHING`, which is labelled work in progress. Register the provider but leave the flag off until it's stable |
| Search | `@medusajs/search` with `search-postgres` | Postgres full-text search, `POST /store/search`, InstantSearch adapter, index kept in sync from catalog events | Index declarations for B2B fields once product attributes are placed | On by default. Index declared with `defineSearchIndex` |
| Draft orders admin | `@medusajs/draft-order` | Admin UI for draft orders. The API and workflows are in core | Quote screens on top | Added automatically by `defineConfig`. Already a dependency of `apps/api` |
| Inventory, multi-warehouse, B2B pricing | Native modules | Stock locations, sales channels, customer-group price lists, quantity tiers (`min_quantity`, `max_quantity`) | Nothing | None |
| Observability | `registerOtel` from `@medusajs/medusa` | Traces for HTTP, workflows, queries, and the database through OpenTelemetry | Exporter choice, tenant ID attribute | `apps/api/instrumentation.ts`. OpenTelemetry packages are Apache-2.0. Optional `@sentry/node` 11.8.0 (MIT, published 2026-10-15) per the Medusa Sentry guide. Env: `OTEL_EXPORTER_OTLP_ENDPOINT`, optional `SENTRY_DSN` |

## Use now (Phase 1): community and templates

| Need | Package | Version, published | Peer OK | Licence, LICENSE file | Repo: last push, stars, open issues | Maintainer |
|---|---|---|---|---|---|---|
| Companies, approvals, quotes | `medusajs/b2b-starter` (template, not a package) | commit `b1e075e`, 2026-10-21 | Pinned to 2.22.0 | MIT, yes | `github.com/medusajs/b2b-starter`: 2026-10-21, 55, 5 | Medusa |

**`medusajs/b2b-starter`:** see `b2b-starter-review.md` for what we port and what we change.

## Phase 1: decide now

Both are Phase 1 work. Neither package is adopted as is. Each is read for its model before we build.

| Need | Candidate | Version, published | Peer OK | Licence, LICENSE file | Repo: last push, stars, open issues | Maintainer |
|---|---|---|---|---|---|---|
| Outbound webhooks | `@lambdacurry/medusa-webhooks` as a possible base | 1.2.0, 2026-04-02 | `^2.13.5`, yes | MIT, **no** | `github.com/lambda-curry/medusa-plugins`: 2026-10-09, 20, 9 | Agency |
| Net terms and trade credit | `@koda-plus/medusa-plugin-trade-credit` as reference | 0.1.0, 2026-10-08 | `^2.12.0`, yes | MIT, yes | `github.com/Koda-Plus/medusa-integrations`: 2026-10-18, 0, 0 | Community |

- **Outbound webhooks.** `architecture.md` already specifies the `webhooks` plugin: per-subscription secrets, retries with backoff, auto-pause, and a delivery log. The Lambda Curry package gives subscriptions and delivery. We check it against those rules in the webhook contract ADR, before the events work starts. We lean towards building, because the rules are ours and the package ships without a LICENSE file.
- **Net terms and trade credit.** The Koda Plus package models credit limits, net 14, 30, and 60 terms, and blocking overdue accounts. It is brand new with no adoption, so we read it and build our own: limits and terms in the `company` plugin, and the offline payment methods in `waylo-pay`.

## Phase 2

| Need | Candidate | Version, published | Peer OK | Licence, LICENSE file | Repo: last push, stars, open issues | Maintainer |
|---|---|---|---|---|---|---|
| Search beyond Postgres (on hold) | `@rokmohar/medusa-plugin-meilisearch` | 2.3.1, 2026-10-03 | `~2.21.1`, yes on 2.21.2, **no** on 2.22.0. Loads on 2.21.2 (test below) | MIT, **no** | `github.com/rokmohar/medusa-plugin-meilisearch`: 2026-10-03, 65, 0 | Community, listed by Medusa |
| Marketing (Klaviyo) | `@oak-digital/medusa-plugin-klaviyo` as reference | 1.0.5, 2026-08-10 | Pinned 2.13.6, **no** | MIT, **no** | No repo in `package.json` | Agency |
| Invoices and PDFs | `@rsc-labs/medusa-documents-v2` as reference | 0.2.11, 2025-04-27 | `^2.7.0`, yes | MIT, **no** | `github.com/RSC-Labs/medusa-documents`: 2025-05-24, 92, 10 | Community |
| CMS sync (Payload) | `@hartl-services/medusa-payload-sync` as reference | 0.5.2, 2026-10-13 | `^2.19.0`, yes | MIT, yes | GitLab `hartl-services-gmbh/pakete/medusa-plugins` (not checked) | Agency |
| Admin sales dashboards | `@agilo/medusa-analytics-plugin` | 1.4.0, 2026-02-26 | `>=2.11.0 <3.0.0`, yes | MIT, **no** | `github.com/Agilo/medusa-analytics-plugin`: 2026-09-27, 29, 7 | Agency, listed by Medusa |
| Wishlist | `@alphabite/medusa-wishlist` | 0.7.6, 2026-10-18 | `^2.13.6`, yes | MIT, yes | `github.com/alphabite-dev/medusa-wishlist`: 2026-10-18, 8, 5 | Agency, listed by Medusa |
| Reviews | `@lambdacurry/medusa-product-reviews` | 1.4.0, 2026-04-02 | `^2.13.5`, yes | MIT, **no** | `github.com/lambda-curry/medusa-plugins`: 2026-10-09, 20, 9 | Agency, listed by Medusa |
| Tax service (optional swap-in) | `@u11d/medusa-avalara` | 0.2.3, 2026-10-12 | No peer range declared. Built against `^2.8.0`. Loads on 2.21.2 (test below) | MIT, yes | `github.com/u11d-com/medusa-avalara`: 2026-10-12, 9, 10 | Agency |
| Translations | `@medusajs/translation` | 2.21.2, 2026-09-28 | Exact | MIT, yes | `github.com/medusajs/medusa` | Medusa |
| Enterprise SSO | `openid-client` inside our own auth provider | 6.8.8, 2026-09-05 | n/a | MIT, yes | `github.com/panva/openid-client`: 2026-10-12, 2433, 0 | Community, widely used |
| HubSpot, Segment, ShipStation, EasyPost, product feeds, punchout | Build from the Medusa recipe or tutorial | n/a | n/a | ours | n/a | us |

What each gives us, what we'd still build, and config:
- **Meilisearch.** Not adopted: Typesense is the engine ([0021](adr/0021-typesense-search-provider.md)). Notes kept for reference.
  - Since 2.0 it is a provider for Medusa's own Search module, so indexing, seeding, and `POST /store/search` stay native. It adds relevance tuning, facets, typo tolerance, per-locale indexes, an admin settings page, and extra store routes.
  - Needs a Meilisearch server (1.20+, Community Edition only) and Node 22.12+. Each Medusa minor has changed the Search module, so its version tracks Medusa's minor exactly. Upgrade them together.
  - Config: the plugin in `plugins`, plus the provider `@rokmohar/medusa-plugin-meilisearch/providers/meilisearch` under `@medusajs/medusa/search`. Options `config.host`, `config.apiKey`. Env: `MEILISEARCH_HOST`, `MEILISEARCH_API_KEY`. Install it on the worker too, or indexes stay empty.
- **Klaviyo, HubSpot, Mailchimp, Segment.** Subscribers that push profile and order events through the vendor SDK. No v2 package supports 2.21, so we build one plugin per vendor once the merchant picks one. Env per vendor API key. If the integration spec treats marketing tools like ERPs, these become connectors outside this repo, fed by outbound webhooks *(verify, integration spec)*.
- **Invoices and PDFs.** The RSC package gives invoice and packing slip templates and admin settings, but it hasn't been released since 2025-04. Build from the Medusa invoice tutorial, triggered by `order.placed` or fulfillment, stored through the file module.
- **Payload sync.** Push product, category and collection changes to Payload, keyed by Medusa id, with nothing stored on the Medusa side ([0019](adr/0019-catalog-sync-from-medusa-to-payload.md)). Build to the catalog contract.
- **Admin dashboards.** Adds sales, order, and customer charts to the admin. Evaluate once real orders flow.
- **Wishlist and reviews.** Store routes and admin screens for each. Low B2B priority. Wishlist may double as saved lists for reordering.
- **`@u11d/medusa-avalara` (optional tax service).** Only if a merchant or developer wants AvaTax in place of our provider.
  - What it gives us: an `ITaxProvider` on AvaTax. Sales invoice on `order.placed`, commit on `order.completed`, void on `order.canceled`. Product tax codes and customer exemption codes (entity use codes) with admin screens. Address validation. A cache of Avalara data fed by scheduled jobs.
  - What we'd still build: returns and refunds (it has no return handler, *verify*), company-level exemptions (it stores them per customer), and tests for our flows. Filed documents can't be voided through the API, so cancelling after filing needs a manual adjustment.
  - Config: wrap the config with `withAvalaraPlugin(config, options)`, or register these by hand:
    - three modules: `avalara-product`, `avalara-customer`, `avatax-factory`
    - the `providers/avatax` tax provider under `@medusajs/medusa/tax`
  - Options: `accountId`, `licenseKey`, `environment`, `companyId`, `companyCode`, plus optional `defaultTaxCode` and `shippingTaxCode`. Env: `AVALARA_ACCOUNT_ID`, `AVALARA_LICENSE_KEY`, `AVALARA_ENVIRONMENT`, `AVALARA_COMPANY_ID`, `AVALARA_COMPANY_CODE`.
  - Ships its own migrations. Depends on the legacy Cache module (`Modules.CACHE`), which 2.21 still registers by default.
- **Translations.** Native translation module behind `MEDUSA_FF_TRANSLATION`, which is not an Enterprise flag. US-first launch, so it waits.
- **Enterprise SSO.** Our own auth provider on the MIT auth provider API, using `openid-client` for discovery, PKCE, and token validation. Per-tenant issuer, client ID, and secret.

## Skip

| Package | Reason |
|---|---|
| `@medusajs/rbac`, `@medusajs/auth-oidc` | Proprietary Enterprise Edition |
| `@punchcommerce/punchcommerce-medusa-plugin` | Proprietary licence and tied to a SaaS |
| `@wanderwares/medusa-product-feeds`, `medusa-meta-commerce`, `@oak-digital/medusa-plugin-ratings` | Unlicensed |
| `medusa-plugin-content`, `medusa-shippo-fulfillment` | No licence |
| `@medusajs/payment-stripe` and community payment plugins | Payments go only through Waylo Pay |
| `@medusajs/commerce-mcp-plugin` | Medusa Cloud only. We ship our own MCP server (`@waylo-commerce/mcp`, ADR 0020) |
| `@medusajs/loyalty-plugin` | Consumer-oriented |
| `@perseidesjs/medusa-plugin-rate-limit` | Repo archived. Rate limit at the edge or in our own middleware |
| `@webbycrown/medusa-quantity-pricing-rules` | Native price lists already support quantity tiers |
| `@luluhoc/medusa-search-meilisearch`, `medusa-plugin-elasticsearch` | Low adoption next to the Meilisearch provider above |
| Odoo and QuickBooks packages (`@techmarbles/medusa-odoo-connector`, `@odooconnector/medusa-odoo-connector`, `@bambiste/medusa-odoo`, `quickbooks-sync-medusajs`, `quickbooks-medusa-plugin`) | 0.x, pinned to 2.12 to 2.15, or no public repo |
| `@eancarr/klaviyo-medusa`, `@reorderjs/reorder`, `@devx-commerce/strapi`, `@oak-digital/product-feed` | Pinned to an older Medusa version |
| v1-only plugins (`medusa-plugin-algolia`, `medusa-plugin-mailchimp`, `medusa-plugin-segment`, `medusa-plugin-sentry`, `medusa-fulfillment-shipstation`, `medusa-plugin-typesense`) | Don't support Medusa v2 |

No GPL, AGPL, LGPL, SSPL, or BUSL licence turned up among the npm candidates. The installed tree has one LGPL exception, sharp's libvips binaries, listed in [`dependency-licences.md`](dependency-licences.md).

## Load test on 2.21.2
2026-10-19. A clean npm project outside the repo with `@medusajs/medusa`, `framework`, `admin-sdk`, and `cli` at 2.21.2, `@medusajs/ui` 4.2.6, and both candidates.

| Check | `@u11d/medusa-avalara` 0.2.3 | `@rokmohar/medusa-plugin-meilisearch` 2.3.1 |
|---|---|---|
| Install resolves with npm's strict peers | Yes. No peers declared, so nothing is checked | Yes, `~2.21.1` admits 2.21.2 |
| Every compiled server file loads under 2.21.2 | Yes, 66 of 66 | Yes, 25 of 25 |
| Provider matches the 2.21.2 interface | `getIdentifier` and `getTaxLines(itemLines, shippingLines, context)` match `ITaxProvider` | Exports `MeilisearchSearchProviderService` for the Search module |
| Undeclared imports | `@medusajs/utils`, `@medusajs/framework`, `zod` (not in its dependencies) | `@medusajs/utils`, `zod` (not in its dependencies) |

- Undeclared imports resolve in this repo only because `.npmrc` sets `shamefully-hoist=true` and hoists `@medusajs/*`. Keep that, or add them as direct dependencies of the API.
- Not done yet: a boot test against Postgres and Redis, migrations, and an end-to-end checkout with each. That happens when each is adopted.

## Adopting a plugin
Before a package goes into `apps/api` or a plugin:
1. **Licence.** Allowed per the policy above, in both `package.json` and the LICENSE file. Record a missing file here. Check its production dependencies too.
2. **Version.** Pin the exact version, no `^` or `~`. Its `@medusajs/*` peer range admits our exact version. A peer pinned to another version is a skip.
3. **Install test.** `pnpm install` with no new peer warnings for `@medusajs/*`. List any undeclared imports.
4. **Boot test.** `pnpm dev:api` boots with it registered, its migrations run on a fresh database, and its admin screens load. It also starts in worker mode if it has subscribers or jobs.
5. **Flow test.** One integration test that covers what we use it for.
6. **Config.** Every option comes from env, every variable is in `.env.template`, and secrets never go in config defaults.
7. **Owner.** One named owner on the team who reads its changelog and issues.
8. **Upgrade watch.** On each Medusa upgrade, the owner checks its peer range, release notes, and open issues before the upgrade merges. If it lags more than one Medusa minor, we fork it under the same licence or replace it.
9. **Record.** Add or update its row here with the date checked.
