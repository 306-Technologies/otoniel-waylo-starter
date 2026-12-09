# apps/web: storefront

TanStack Start storefront, based on the Medusa B2B Starter storefront (MIT, see `THIRD_PARTY_NOTICES.md`). Root `AGENTS.md` rules apply.

## Commands
- `pnpm dev:web` (root), on http://localhost:8000.
- `pnpm --filter @waylo-commerce/web check-types | lint | build`

## How it is put together
- Company data comes from the company plugin's `/store/companies/me` routes. `lib/data/customer.ts` builds the starter's `customer.employee` shape from the membership, company and employee routes, so components read `customer.employee.company`, `.role` and `.permissions`.
- Company and employee types come from `@waylo-commerce/types` (the OpenAPI contract). Don't hand-write API shapes in `src/types`.
- Use `permissions` to decide what to show, never to enforce. The backend checks every call (ADR 0008).
- The backend links carts to the customer's company. Don't write `company_id` into cart metadata.
- B2B code without a backend yet (bulk add, free shipping, invites) stays in the tree behind `lib/features.ts`, off. Turn a flag on only when its backend ships. Quotes, spending limits and approvals are on.
- `retrieveCart` attaches `b2b_status` from `GET /store/carts/:id/b2b-status`. Checkout and cart screens read approval state through `getCartApprovalStatus(cart)`, which only reads that.
- `catalog.visibility` and `catalog.mode` come from `GET /store/b2b-settings` in the `_main` `beforeLoad`. Components read `useCatalogAccess()` (`showPrices`, `canOrder`) to hide prices, add to cart, the cart and checkout. Only `isApprovedBuyer(customer)` counts as signed in, as on the backend. Under `login_to_view` a guest is redirected to `/account` from the catalog sections (`CATALOG_SECTIONS` in `_main.tsx`); CMS pages stay open. Every catalog fetch must send `getAuthHeaders()`, and search runs through a server function for the same reason, or a signed-in buyer looks like a guest.
- Spending limits come from `GET /store/companies/me/spending` (`useSpending`). The cart only compares its total with `remaining` to grey out checkout; the backend enforces the limit.
- Quote screens read the starter's shapes, which the quote plugin keeps. The company comes from `quote.company`, not `customer.employee.company`. Requesting a quote drops the cart cookie: the backend refuses checkout of a quoted cart (`cart_quoted`).
- Stripe and PayPal code from the starter is present but dormant until a payment provider is configured.
- The order page shows "Download invoice" once `GET /store/orders/:id/invoice` returns one. The PDF comes through the `downloadOrderInvoice` server function as base64, because the auth token is an httpOnly cookie the browser can't send to the backend.
- Card and ACH (`pp_card_waylo-pay`, `pp_ach_waylo-pay`) tokenize in the browser with Accept.js (`lib/waylo-pay/accept-js.ts`); the session gets only the nonce, plus the ACH debit authorization text (contract: `Waylo Pay` tag in the store spec). The fields have no `name` and their values never go to a server function. Both are hidden until `NEXT_PUBLIC_AUTHORIZE_NET_API_LOGIN_ID` and `_CLIENT_KEY` are set. A nonce is single use, so every payment step submit creates a new session.
- Pay by invoice (`pp_invoice_waylo-pay`) is dropped from the payment options unless `GET /store/companies/me/credit` says the company's net terms are `active` (`lib/data/server/payment.ts`); checkout enforces it. The optional PO number is saved to the cart's `metadata.po_number`, which Medusa copies to the order.

## CMS content ([ADR 0017](../../docs/adr/0017-storefront-pages-from-payload-blocks.md))
- Payload runs in `apps/cms`, not here ([ADR 0015](../../docs/adr/0015-payload-runs-as-its-own-app.md)). Never import `payload` or the CMS config into the storefront.
- Read pages over the CMS REST API in server code, as `docs/specs/content/` describes. Render rich text with the storefront's own Lexical renderer, never `dangerouslySetInnerHTML`. JSON-LD goes through `head().scripts` with the escape in `docs/specs/content/README.md`.
- `lib/data/server/cms-pages.ts` reads and caches pages; `lib/cms/map.ts` turns CMS JSON into the plain props in `lib/cms/types.ts`, and is where every link, anchor and image is checked. Components in `modules/cms` only see those props. A new block adds a mapper case, a component in `modules/cms/blocks` and a registry case in `modules/cms/templates/cms-page.tsx`.
- Live preview: `routes/preview/` (token, data, exit) and `lib/data/server/cms-preview*.ts`. A draft renders only with a valid `__Host-waylo-preview-<id>` cookie for that slug, and never goes through the published cache. The browser posts edits to `/preview/data`, never to the CMS. The token format is in the contract; the CMS side is `apps/cms/src/payload/preview.ts`.
- `/<countryCode>` renders the CMS page `home`, or the home built in code when there is none or the CMS doesn't answer. Other pages are `routes/$countryCode/_main/$slug.tsx`. A new top-level route adds its slug to the reserved list (`docs/specs/content/`).

## Gotchas
- Needs `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` in `.env.local`, created in the admin under Settings > Publishable API Keys.
- Routes are prefixed by country code. `NEXT_PUBLIC_DEFAULT_REGION` must be a country in a seeded region (`dk` with the current seed).
- `NEXT_PUBLIC_STORE_NAME` sets the name in the header, footer and titles (`lib/brand.ts`).
- Product, category and collection pages pre-render only when the backend is reachable at build time. Otherwise they render on request.
- AI slots: `modules/ai-slots/ai-slot.tsx` on the header, search, category, product, home, cart, quick order and account pages. Contracts are in `@waylo-commerce/ai-slots`; the server function (`lib/data/server/ai-slots.ts`) holds `WAYLO_AI_KEY`, so the key never reaches the browser. No key shows the setup state (the compact header slot shows nothing); a refused key shows an error, logs `waylo_ai.key_rejected` and posts to `WAYLO_AI_ALERT_WEBHOOK_URL`. Slots load after the page and never throw. Built against an in-repo mock until Waylo's mock package is available; swap the client in `createClient`, nothing else. No other AI or search providers, no fallbacks.
- Quick order (`/account/quick-order`), saved carts (`/account/saved-carts`) and reorder (order page) call the `quick-order` and `saved-carts` plugins. Bulk add uses the bulk route for signed-in buyers and adds line by line for guests. Saving a cart drops the cart cookie; opening a saved cart sets it.
