# 0006: Quotes are accepted through native draft order conversion

Status: proposed
Date: 2026-10-19

## Context
- The B2B Starter builds a quote as a native draft order (created with `createOrdersWorkflow`, `is_draft_order: true`) plus a native order edit (`beginOrderEditOrderWorkflow`), with a thin `quote` module for status and messages. This is native-first and sound.
- On acceptance it confirms the order edit, then sets `is_draft_order: false` and `status: pending` through a custom step (`workflows/order/steps/update-order.ts`, `rest as any`) whose compensation is likely broken.
- In 2.21.2, `convertDraftOrderWorkflow` takes a lock, refreshes tax lines, reserves inventory, emits `reservation-item.created` and `order.placed`, and releases the lock (`core-flows/dist/draft-order/workflows/convert-draft-order.js`). The starter's path does none of it.
- Found by reading the code: accept, reject, preview, and messages routes don't check the quote belongs to the caller. Creating a quote doesn't check the cart belongs to the caller.
- Reject and send don't check the current status, so an accepted quote can be rejected.
- Quote links use `MedusaModule.setCustomLink`. 2.21.2 `defineLink` supports `readOnly: true` for the same purpose.

## Decision
- Keep the design: native draft order and order edit as the quote body, plus a thin quote module. The plugin is ported from the starter's quote module, workflows, routes, and admin screens, with the fixes below. Its response shapes are kept so the imported storefront screens work.
- The merchant edits lines and prices through the native `/admin/order-edits/...` routes, as the starter's admin screen does. The quote module adds no line editing of its own.
- Creating a quote begins an order edit, so one is always open: send requests it (if the admin screen hasn't) and accept confirms it, with or without changes. The starter stored the edit preview's id as `order_change_id`, which is the order's id; we store the change's id.
- Middleware guards Medusa's routes for a quote's draft order, with `quote_not_editable`. Order edit item and shipping changes and the edit request are allowed only while the quote is `pending_merchant`, because Medusa allows edits on a requested change. Beginning, cancelling, or confirming an order edit, updating, deleting, or converting the draft order, and every draft order edit route are always refused, since they would bypass the quote or close its edit. The buyer accepts exactly what was sent.
- The buyer's preview shows the draft order without the edit while `pending_merchant`, so unsent prices are never shown.
- A quoted cart is refused at `POST /store/carts/:id/complete` by route middleware: Medusa allows one handler per workflow hook, and the company plugin owns `completeCartWorkflow.hooks.validate`.
- Model: `quote` (`status`, `customer_id`, `company_id`, `draft_order_id`, `order_change_id`, `cart_id`, `expires_at`, `accepted_at`), `quote_message` (`quote_id`, `admin_id` or `customer_id` for the author, as in the starter, `item_id`, `text`). Read-only links to order, cart, order change, customer, company, and the message's admin user and customer with `defineLink(..., { readOnly: true })`.
- States and transitions, enforced by one step with a transition table:
  - `pending_merchant → pending_customer` (merchant sends)
  - `pending_customer → accepted | customer_rejected`
  - `pending_merchant | pending_customer → merchant_rejected`
  - `pending_customer | customer_rejected → pending_merchant` (buyer asks for changes, without having to reject first)
  - `pending_customer | customer_rejected → expired` (job, once past `expires_at`)
- Acceptance: validate state and ownership, confirm the order edit with `confirmDraftOrderEditWorkflow`, then run `convertDraftOrderWorkflow`. Not `confirmOrderEditRequestWorkflow`: it reserves stock for edited lines, and conversion then reserves every line again. The source cart is not changed; the quote's unique `cart_id` is what keeps it from being quoted again or checked out.
- Quotes belong to a company. Employees with the `view_company_quotes` permission (in `company.role_permissions`, default `admin` and `viewer`) see all company quotes; others see their own. Requesting, accepting, rejecting, and asking for changes need `shop`, on a quote the caller can see.
- `quote.enabled` off refuses every store quote route with 403 `quotes_disabled`. Admin routes keep working so merchants can read history.
- Expiry: `expires_at` set when sent, from a tenant setting (default 30 days), and cleared when the buyer asks for changes. Reject and expiry change only the status; the edit stays open.
- Payment for an accepted quote is taken on the converted order's payment collection (quote flow in `docs/architecture.md`), with timing from `payment.capture_timing.quoted`. The quote plugin doesn't take payment itself.
- Events: `quote.requested`, `quote.sent`, `quote.changes-requested`, `quote.accepted`, `quote.rejected`, `quote.expired`, `quote-message.created`.
- Contract: the `Quotes` operations in `docs/specs/openapi/` and `quote.*` / `quote-message.*` in `docs/specs/events/`.

Rejected:
- Keep the custom order update: skips stock, tax, lock, and the order event.
- Quotes as carts with custom prices: carts reprice on refresh and don't support merchant edits with history.
- Quotes as a separate document converted into a new order: duplicates what draft orders and order edits already do.

## Consequences
- Accepted quotes behave like any other placed order for inventory, tax, and events, so downstream integrations need no quote-specific path.
- Stock isn't held while a quote is open. Acceptance can fail if stock ran out, and the buyer sees why.
- Confirm then convert is the documented order: confirming an order edit on a draft order applies the changes to the draft and bumps its version, and `convertDraftOrderWorkflow` then recomputes tax lines before placing it (Medusa draft orders docs). An integration test covers it.
- The admin quote screen can reuse the `@medusajs/draft-order` admin UI where it fits.
- We know it works when an accepted quote creates reservations and one `order.placed`, and every invalid transition and cross-company access fails.
