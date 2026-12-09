# plugins/approval: company approval of carts

Owns the `approval` module (`approval_request`, `approval_decision`). Contract: the `Approvals` operations in `docs/specs/openapi/` and `approval-request.*` events. Design: ADR 0005 and 0008.

## Rules
- A cart needs approval when `approval.enabled` and its total reaches `approval.threshold_amount[currency]` (no entry means every cart), or when it goes over the buyer's spending limit and `spending.over_limit_action` is `require_approval`. Pure in `approvals/approval-policy.ts`.
- Checkout needs the cart's latest request `approved` with a `cart_snapshot_hash` equal to the cart now (`approvals/cart-snapshot.ts`: customer, email, delivery and billing address, lines, promotions, shipping, total). Request approval after shipping is chosen, or adding it invalidates the approval.
- One open (`pending` or `approved`) request per cart, enforced by a partial unique index. A new request first closes open ones that no longer hold: pending past `expires_at` (expired) and approved for a cart that has since changed (invalidated). A pending request past `expires_at` stops locking at once; the job marks it `expired` within 15 minutes.
- Requesting approval holds Medusa's own cart lock (key = cart id) from reading the cart to saving the request, so no cart change lands in between.
- Approvers need `approve` in the request's company. Self-approval (compared by customer, not employee row) only with `approval.allow_self_approval`. One rejection settles it; approvals settle it at `required_approvals`. Decisions hold a per-request lock.
- A decision rechecks the cart hash. If the cart changed while pending, no decision is recorded and the request becomes `invalidated`. A decision on a cart already checked out is refused.
- Price-list changes don't need their own check: a cart keeps the unit prices it was priced at until a cart workflow refreshes it, those workflows are locked while pending, and any refresh after approval changes the hash, so checkout sees the new prices only through a new request.
- Status updates only apply to rows still in the expected status (`updateApprovalRequestsStep` `from`), and events are emitted only for rows actually changed. It is read-then-write, not a row lock: decisions are serialised by their lock, the rest rely on `from`.

## Gotchas
- Medusa allows one handler per workflow hook. The company plugin owns `addToCartWorkflow.validate`, `updateLineItemInCartWorkflow.validate`, `completeCartWorkflow.validate` and `transferCartCustomerWorkflow.validate`, so this plugin registers its checks through `@waylo-commerce/company/cart-checks` (`workflows/hooks/cart-checks.ts`, and the items check in `cart-lock.ts`). Don't add those hooks here.
- The lock is `workflows/hooks/cart-lock.ts` (its own `validate` hooks and a registered cart items check) plus middleware on `DELETE /store/carts/:id/line-items/:line_id`, which has no hook. That middleware runs outside the cart lock; it is race-safe only because Medusa 2.22's `deleteLineItemsWorkflow` runs hooked sub-workflows (promotions, payment refresh) inside its lock. Recheck this and every new cart route on a Medusa upgrade.
- Invalidation listens to `cart.updated`, but not every cart change emits it (promotions and tax updates don't). So it is a courtesy for the buyer, not a guarantee: checkout and new requests recompute the hash themselves. HTTP tests that wait for it fail if a running `pnpm dev:api` shares the same Redis; see `docs/conventions/testing.md`.
- Without a Redis locking provider, the cart and decision locks are per process. With more than one API instance, register it (see the company plugin notes).
- `GET /store/carts/:id/b2b-status` reports what checkout would refuse and why. The storefront reads it; it never works rules out itself.
