# 0005: Approvals are policy-based and enforced on the server

Status: proposed
Date: 2026-10-19

## Context
In the B2B Starter (paths relative to `apps/backend/src` unless noted):
- Approval settings are two booleans per company, `requires_admin_approval` and `requires_sales_manager_approval`, both default `false`.
- "Approval required" is enforced only by the storefront (`apps/storefront/src/modules/checkout/components/payment-button/index.tsx`). The server's `completeCartWorkflow.hooks.validate` only blocks carts with a *pending* approval, so a cart that never requested one completes through the API.
- Once approved, the lock lifts and the cart can be changed before checkout.
- The lock hooks `addToCartWorkflow`, `updateCartWorkflow`, and `completeCartWorkflow`. In 2.21.2, `updateLineItemInCartWorkflow`, `updateCartPromotionsWorkflow`, and `addShippingMethodToCartWorkflow` also have `validate` hooks that the starter doesn't use. `deleteLineItemsWorkflow` has no hooks.
- Found by reading the code: requesting approval doesn't check cart ownership, and approving doesn't check the approval's company. Any admin user can decide any approval.
- Compensation in `createApprovalStatusStep` and `updateApprovalStep` doesn't fully restore state.

## Decision
- Keep the mechanics: an approval request linked to the cart, enforced through core cart workflow hooks.
- **Policy.** Tenant default with a per-company override, owned by the `approval` plugin. Keys and defaults are in the settings catalogue in `docs/architecture.md`:
  - `approval.enabled` (default `false`) and `approval.threshold_amount` (per currency; none means every order needs approval when enabled).
  - A spending limit breach needs approval when `spending.over_limit_action` is `require_approval` (0004), whether or not `approval.enabled` is on.
  - Approvers need the `approve` permission from `company.role_permissions` (0003).
  - `approval.required_approvals` (default 1), `approval.request_ttl_hours` (default 72), `approval.allow_self_approval` (default `false`).
- **Request.** `approval_request`: `cart_id`, `company_id`, `requested_by`, `status` (`pending`, `approved`, `rejected`, `invalidated`, `expired`), `snapshot_hash` (customer, items, quantities, unit prices, promotions, shipping, total), `expires_at`. Decisions are separate rows (`approver_id`, `decision`, `note`, `decided_at`), so N-of-M and an audit trail fall out of the model.
- **Required check.** A step evaluates the policy for a cart. `completeCartWorkflow.hooks.validate` refuses a cart that needs approval unless it has an `approved` request whose snapshot hash matches the cart now.
- **Lock.** While a request is pending, the `validate` hooks of `addToCartWorkflow`, `updateLineItemInCartWorkflow`, `updateCartWorkflow`, `updateCartPromotionsWorkflow`, `addShippingMethodToCartWorkflow`, and `refreshPaymentCollectionForCartWorkflow` refuse (the first two through the company plugin's cart items checks, ADR 0024), and route middleware refuses `DELETE /store/carts/:id/line-items/:line_id`. `transferCartCustomerWorkflow` is refused while a request is pending or approved, so another employee can't complete the cart on someone else's approval. After approval, a mutation is allowed but the request no longer matches: the completion check compares the snapshot hash, and the `cartUpdated` hook marks the request `invalidated` so the buyer sees why.
- **Who decides.** Approvers must be employees of the cart's company with the approver permission, and can't approve their own request unless `approval.allow_self_approval` is on. Merchant-side approval is not in Phase 1.
- **Routes.** `POST /store/carts/:id/approval-requests`, `GET /store/approval-requests`, `POST /store/approval-requests/:id/decisions`, `GET /admin/approval-requests`. Admin can view, not decide, in Phase 1.
- **Events.** `approval-request.created`, `approval-request.approved`, `approval-request.rejected`, `approval-request.invalidated`, `approval-request.expired`.

Rejected:
- Keep the two booleans: can't express thresholds or limit breaches, which are the common B2B rules.
- Freeze the cart by copying it: Medusa has no frozen cart state, and a copy would split pricing and inventory checks.
- Enforce in the storefront: other clients use the same API.

## Consequences
- More moving parts than the starter. The lock and the snapshot need an integration test on every cart route, plus one proving the hash changes when a price list changes.
- Price changes after approval (for example a price list ending) invalidate the approval when the cart is refreshed. Buyers may see this, so the UI explains it from the API's reason code.
- Merchant-side approval (a sales rep approving) waits on merchant staff permissions (see 0003 and 0011).
- Risk: a future Medusa cart workflow without a `validate` hook bypasses the lock. The Medusa upgrade checklist includes reviewing new cart routes.
- We know it works when no cart that needs approval can be completed through any API path without a matching approved request.
