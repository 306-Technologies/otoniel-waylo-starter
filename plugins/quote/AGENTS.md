# plugins/quote: buyer quotes

Ported from the B2B Starter's quote module, workflows, routes, and admin screens, with the fixes in ADR 0006. Contract: the `Quotes` operations in `docs/specs/openapi/` and `quote.*` / `quote-message.*` in `docs/specs/events/`.

## How a quote works
- A quote is a native draft order plus an open native order edit (`order_change_id`). The merchant changes lines and prices through Medusa's `/admin/order-edits/...` routes; this plugin adds no line editing.
- Status changes go through `validateQuoteTransitionStep`, which applies the table in `quotes/status-transitions.ts` (pure, unit-tested). Add a transition there, never in a workflow.
- Accept runs `confirmDraftOrderEditWorkflow` then `convertDraftOrderWorkflow`, then marks the quote accepted. Never `confirmOrderEditRequestWorkflow`: it reserves stock for edited lines and conversion reserves them again. If conversion fails (stock), the quote stays open.
- Confirming the edit re-prices calculated shipping methods, so a quote with calculated shipping can be charged a different shipping amount from the one sent. Use flat-rate shipping options on quotes until accept checks the total *(verify, open)*.
- `expires_at` is set on send from `quote.validity_days` (company override first) and cleared when the buyer asks for changes. `jobs/expire-quotes.ts` expires `pending_customer` and `customer_rejected` quotes past it.

## Gotchas
- Response shapes follow the starter (`draft_order`, `messages` with `admin` and `customer`, preview as `quote.order_preview`) because the imported storefront reads them. Field lists live in `api/projections/quote.ts`; use `relation.*`, not the starter's `*relation`, which only works through `req.queryConfig`.
- The starter reached the company through `customer.employee.company`. Our employee link resolves only from the employee side, so quotes carry `company_id` and a read-only `company` link instead.
- `middlewares.ts` guards Medusa's own order edit, order change, order, and draft order routes for quote draft orders (`api/middlewares/guard-quote-orders.ts`). Keep that list in step with Medusa's routes when upgrading.
- A quoted cart is refused at `POST /store/carts/:id/complete` by middleware, not a `completeCartWorkflow` hook: Medusa allows one handler per hook and the company plugin owns it. Payment webhooks complete carts without that route (`processPaymentWorkflow`), so before a webhook-capable payment provider ships, move the check into the company plugin's hook *(verify, open)*.
- Store responses must not carry the order change: its actions hold the merchant's unsent prices and `internal_note`. The preview is built from named fields (`toQuoteOrderPreview`), never a spread of `previewOrderChange()`.
- The draft order guard lets accepted quotes through: the placed order is an ordinary order from then on.
- Store routes and workflows read the company membership through `@waylo-commerce/company/membership`. Buyers see their own quotes; `view_company_quotes` sees the company's. Actions need `shop`.
- `quote.enabled` off refuses every `/store/quotes` route (403 `quotes_disabled`). Admin routes keep working.
- Shipping isn't copied from the cart: cart shipping methods can't be created on a new order as they are. The merchant adds shipping in the order edit.
