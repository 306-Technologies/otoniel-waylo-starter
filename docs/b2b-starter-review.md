# B2B Starter review

What we take from the Medusa B2B Starter and why. Reviewed 2026-10-19, rechecked 2026-10-21.

## Baseline
- `medusajs/b2b-starter-medusa` is archived and pins Medusa 2.8.4. Not used.
- `medusajs/b2b-starter` is the current starter. Reviewed at commit `3ed7131` (2026-10-02), rechecked at `b1e075e` (2026-10-21), pinned to `@medusajs/*` 2.22.0, the same version as `apps/api`. MIT licence: keep the copyright notice on anything copied.
- Changes from `3ed7131` to `b1e075e`: `@medusajs/*` 2.21.2 to 2.22.0, storefront on Next.js 16 (`revalidateTag(tag, { expire: 0 })`), and an `AGENTS.md`. No B2B logic changed, so the findings below stand.
- Medusa 2.22.0 ships no company, quote, approval, or spending limit concepts. It does ship customer groups, price lists, promotions with `customer.groups.id` rules, draft orders (`convertDraftOrderWorkflow`), order edits, and hooks on the cart workflows. Admin RBAC exists behind `MEDUSA_FF_RBAC`, covers admin users only, and is proprietary Enterprise Edition code, so we don't use it ([0011](adr/0011-no-medusa-enterprise-features.md)).
- Medusa facts below were checked in the 2.21.2 npm tarballs (`@medusajs/core-flows`, `medusa`, `utils`). The cart workflow hooks, `completeCartWorkflow`, `deleteLineItemsWorkflow`, `convertDraftOrderWorkflow`, and `defineLink` facts were rechecked in 2.22.0 and still hold.

Paths in this document are relative to the starter repo: `backend/` means `apps/backend/src/`, `storefront/` means `apps/storefront/src/`.

## Decisions

| Area | Starter approach | Verdict | Why | ADR |
|---|---|---|---|---|
| Companies | `company` module, 1:1 link to a native customer group | **Adapt** | The shape is right and native-first. Needs a plugin, a spec, membership checks, structured addresses, a tax ID, tenant-setting defaults, and a delete that cleans up links. | [0002](adr/0002-b2b-domains-as-plugins.md), [0003](adr/0003-company-membership-and-buyer-roles.md) |
| Cart and order to company | Link built from client-supplied `metadata.company_id` | **Rebuild** | The buyer controls which company a cart belongs to, and the order link hangs off a workflow checkout doesn't run. Resolve it on the server from the signed-in customer. | [0003](adr/0003-company-membership-and-buyer-roles.md) |
| Employees and buyer roles | `employee` model linked to a customer, role kept in auth metadata and in `is_admin` | **Rebuild** roles, keep the employee to customer link | Two sources of truth, role checks that ignore company membership, broken compensation, no invite flow, signup orchestrated by the storefront. | [0003](adr/0003-company-membership-and-buyer-roles.md) |
| Spending limits | Number on the employee, checked in the complete-cart hook and in the storefront | **Rebuild** | The server check ignores past spend and the reset window. No currency handling. Cancelled orders count. | [0004](adr/0004-spending-limits.md) |
| Approvals and cart lock | `approval` module, two fixed approver types, cart workflow hooks block pending carts | **Rebuild** the domain, **adapt** the hook mechanics | "Approval required" is enforced only by the storefront. Approved carts can still change. Several cart mutations aren't locked. Rules are hardcoded booleans. | [0005](adr/0005-approvals.md) |
| Quotes and messages | Thin `quote` module over a native draft order and a native order edit | **Adapt** | Native-first and sound. But acceptance flips `is_draft_order` directly instead of running `convertDraftOrderWorkflow`, so it skips tax refresh, inventory reservation, the lock, and `order.placed`. | [0006](adr/0006-quotes-on-draft-orders.md) |
| Bulk add to cart | Thin route over native `addToCartWorkflow` | **Adapt** | Native multi-item add already exists. The validator accepts zero and negative quantities. | [0007](adr/0007-bulk-and-quick-order.md) |
| Quick order (SKU entry, CSV upload, reorder) | Not in the starter | **Rebuild** (new) | Core B2B buying flow, nothing to reuse. | [0007](adr/0007-bulk-and-quick-order.md) |
| Pricing and promotions | Native, via the company's customer group | **Reuse** | Price lists and promotions already target customer groups. | none |
| Free-shipping progress | Custom read route | **Skip** for Phase 1 | Nice to have, untyped, no auth. Native shipping option rules cover the pricing. | none |
| Native search (`defineSearchIndex`) | Native 2.21 search plus a store route | **Reuse** native | Not B2B-specific. Decide with the search plugin choice in the [plugin shortlist](plugin-shortlist.md). | none |
| Admin UI | Three admin routes plus 27 vendored dashboard component files | **Adapt** | Port each screen into its plugin's `src/admin`, typed, using the tenant currency instead of a "USD" fallback. Reuse the `@medusajs/draft-order` admin UI where it overlaps. | [0002](adr/0002-b2b-domains-as-plugins.md) |
| Storefront B2B pages | Account, company, approvals, quotes pages; checkout company step | **Adapt** as reference | Port layouts into `apps/web`. Move every business rule (approval required, spending limit, company resolution, signup) to the backend. | [0008](adr/0008-business-rules-in-the-backend.md) |
| Seed data | Europe region, EUR and USD demo | **Skip** | US-first seed is its own task. | none |

## Cross-cutting findings
- **App, not plugins.** All domain code is in the backend app: three local modules (`company`, `quote`, `approval`) registered in `medusa-config.ts`, 8 link files in `backend/links/`, workflows in `backend/workflows/`. Nothing can be installed or versioned on its own.
- **No events.** `backend/subscribers/` and `backend/jobs/` contain only a README. No workflow calls `emitEventStep`. Nothing tells a buyer or merchant that a quote was sent or an approval is waiting.
- **Loose types.** 46 matches for `as any`, `: any`, `<any>`, or `Record<string, any>` across 21 backend files, and 53 in the storefront. Several are `as unknown as` casts on enum fields (for example in `backend/workflows/approval/steps/create-approvals.ts`).
- **Few tests.** Three HTTP integration specs, 678 lines: store companies, store quotes, admin quote messages. Nothing for approvals, spending limits, employees, roles, or the cart lock. No unit tests.
- **Authorization.** Found by reading the code, not by running it: several store routes check that the caller is a signed-in customer but not that they belong to the company, cart, approval, or quote in the URL. Details per area below.
- **Errors.** Hooks throw plain `Error` instead of `MedusaError`, and two routes check `errors.length` after `workflow.run()` with `throwOnError: false` (`backend/api/store/approvals/[id]/route.ts`, `backend/api/store/carts/[id]/approvals/route.ts`), which our conventions forbid.
- **Hardcoded values.** Approval defaults and the `monthly` reset period are fixed in model defaults. The admin falls back to "USD" in four files. The storefront hardcodes `SEARCH_PRICE_CURRENCIES = ["eur", "usd"]` and calls `@vercel/analytics` `track()` nine times.

## Companies
**What it does.** Company CRUD for admin and store. Each company is linked to one native customer group, so group price lists and promotions apply to its buyers.

**Evidence.**
- Model `backend/modules/company/models/company.ts`: `name`, `email`, `phone`, flat `address`, `city`, `state`, `zip`, `country`, `logo_url`, nullable `currency_code`, `spending_limit_reset_frequency` (`never`, `daily`, `weekly`, `monthly`, `yearly`, default `monthly`), has many `employees`.
- Links: `company-customer-group.ts` (1:1), `company-carts.ts` (company to many carts), `order-company.ts`, `company-approval-setting.ts`.
- Workflows `backend/workflows/company/workflows/`: create (also creates approval settings and links them), update, delete, add and remove customer group.
- Routes `backend/api/admin/companies/**`, `backend/api/store/companies/**`.

**Problems.**
- Found by reading the code: `POST` and `DELETE /store/companies/:id` only require a signed-in customer (`backend/api/store/companies/middlewares.ts`). Any buyer can update or delete any company. `GET /store/companies/:id` returns any company.
- `POST /store/companies/:id` has no body validator and spreads `req.body` into the update (`backend/api/store/companies/[id]/route.ts`).
- `POST /store/companies` lets any signed-in customer create companies, in bulk (array input accepted).
- `deleteCompaniesWorkflow` deletes the company and its approval settings only. Employees, the customer group link, cart links, and order links are left behind.
- One flat address, no billing and shipping split, no tax ID or exemption.

**Keep.** The module boundary, the 1:1 customer group link, and the add and remove customer group workflows.

**Change.** Structured addresses, tax ID, membership guard, validated bodies on every route, a delete that cascades with compensation, defaults from tenant settings, events.

**Target design.** The `company` plugin owns `company` and `employee`. A company has billing and shipping addresses, a tax ID, an optional exemption reference, a currency, and a link to exactly one customer group created with it. Store routes act only on the caller's own company, resolved by the membership guard. Merchants create and manage companies in the admin. Whether buyers can self-register a company, and whether that needs merchant approval, is a tenant setting.

**Porting checklist.**
- [ ] OpenAPI spec for admin and store company routes in `docs/specs/openapi/`.
- [ ] Event schemas: `company.created`, `company.updated`, `company.deleted`.
- [ ] Port models with the new fields; new migration (never reuse the starter's).
- [ ] Port links with `defineLink`.
- [ ] Membership guard middleware, with tests for cross-company access on every route.
- [ ] Delete workflow with cascade and compensation.
- [ ] Admin company screens, retyped.

## Cart and order to company
**What it does.** Ties a cart, and later its order, to the buyer's company.

**Evidence.**
- `backend/workflows/hooks/cart-created.ts` links the cart to `cart.metadata.company_id` in `createCartWorkflow.hooks.cartCreated`.
- `storefront/lib/data/cart.ts` sets `company_id` from the customer's employee record when it creates a cart.
- `backend/workflows/hooks/order-created.ts` links the order to `order.metadata.company_id` in `createOrderWorkflow.hooks.orderCreated`.

**Problems.**
- The company comes from client-supplied metadata. A buyer can create a cart under another company's ID.
- In 2.21.2, `completeCartWorkflow` creates orders with `createOrdersStep`, not `createOrderWorkflow` (`core-flows/dist/cart/workflows/complete-cart.js`), so the `orderCreated` hook on `createOrderWorkflow` doesn't run at checkout. The starter's only order hook is on `createOrderWorkflow`, so the order to company link is never created for storefront orders.
- The quote flow creates its draft order without metadata, so quoted orders have no company either.

**Keep.** The link definitions.

**Change.** Resolve the company on the server from the authenticated customer. Create the order link from the cart's company in `completeCartWorkflow` and `convertDraftOrderWorkflow` paths.

**Target design.** `createCartWorkflow.hooks.cartCreated` looks up the customer's employee record and links the cart to that company, ignoring metadata. A subscriber on `order.placed` (or a hook on `completeCartWorkflow` once it is typed) copies the cart's company link to the order. Transferring a cart to another customer re-resolves the company.

**Porting checklist.**
- [ ] Hook on `createCartWorkflow.cartCreated` and `transferCartCustomerWorkflow`.
- [ ] Order link on `order.placed`, idempotent.
- [ ] Integration tests: metadata ignored, guest carts unlinked, order linked after checkout and after quote acceptance.

## Employees and buyer roles
**What it does.** Each employee is a native customer plus an `employee` record with `spending_limit` and `is_admin`. New employees join the company's customer group.

**Evidence.**
- Model `backend/modules/company/models/employee.ts`; link `backend/links/employee-customer.ts`.
- Role: `backend/workflows/employee/steps/set-admin-role.ts` writes `user_metadata.role = "company_admin"` on the buyer's `emailpass` provider identity. `backend/api/middlewares/ensure-role.ts` checks it.
- Signup: `storefront/lib/data/customer.ts` `signup()` creates the customer, then the company, then the employee.

**Problems.**
- Found by reading the code: `ensureRole` checks the role but not that the caller belongs to `req.params.id`. A company admin of one company passes for another.
- `ensureRole` lets anyone through when the company has zero employees. That makes signup work, but also opens every new company.
- On `/store/approvals/:id`, `params.id` is an approval ID, so the company lookup in `ensureRole` finds nothing and only the role is checked.
- `DELETE /store/companies/:id/employees/:employeeId` has no `ensureRole`. `customer_id` on employee create comes from the request body, so an admin can attach any customer.
- `setAdminRoleStep` is typed `Promise<any>`. Its compensation expects `providerIdentityId` but receives `{ employeeId, customerId }`.
- `updateEmployeesWorkflow` only removes the role when `is_admin` becomes false. Setting it to true never adds the role.
- `removeAdminRoleStep` dereferences `providerIdentity.id` without a check, so it throws for customers without an `emailpass` identity.
- `deleteEmployeesWorkflow` deletes the employee only: customer group membership, the customer link, and the role stay.
- The storefront signup swallows employee creation errors with `.catch(console.log)`, leaving a company with no admin.
- The storefront "Send invite" button shows `toast.info("Not implemented")` (`storefront/modules/account/components/invite-employee-card/index.tsx`).

**Keep.** The employee to customer 1:1 link and joining the customer group on create.

**Change.** Roles as data on the employee, one membership guard, backend signup and invite workflows, full cleanup on delete.

**Target design.** An employee has a `role` (`owner`, `admin`, `buyer`, `viewer` by default; the list and permissions per role are tenant settings). The guard resolves the caller's employee from `auth_context.actor_id` and attaches it to the request. Every company-scoped route checks the needed permission against that record. Signup and invite are workflows with compensation.

**Porting checklist.**
- [ ] Employee model with `role`; migration.
- [ ] Guard middleware and a permission helper, with unit tests.
- [ ] Signup workflow (customer, company, admin employee) and invite workflow (token, expiry, accept).
- [ ] Delete workflow that removes group membership and links.
- [ ] Event schemas: `employee.created`, `employee.updated`, `employee.removed`, `company-invite.created`, `company-invite.accepted`.

## Spending limits
**What it does.** Blocks checkout when a buyer's spend in the current period plus the cart exceeds their limit.

**Evidence.**
- `backend/utils/check-spending-limit.ts`: `getSpendWindow`, `getOrderTotalInSpendWindow`, `checkSpendingLimit`.
- Server check in `backend/workflows/hooks/validate-cart-completion.ts` (`completeCartWorkflow.hooks.validate`).
- Storefront copy in `storefront/lib/util/check-spending-limit.ts`, used by the cart drawer, summary, and checkout review.

**Problems.**
- The hook queries only `employee.spending_limit`, then passes the result `as any`. With no `employee.company`, `getSpendWindow` returns the epoch; with no `orders`, spend is zero. The server compares only the current cart total with the limit.
- No currency. The limit is a bare number, `company.currency_code` is nullable and never compared with the cart currency, and order totals in different currencies are summed.
- Cancelled and refunded orders count toward spend.
- Weeks start on Sunday, and windows use the server's local time zone.
- A limit of 0 means "no limit", which is easy to misread.
- No tests.

**Keep.** The concept: a per-buyer limit with a reset period.

**Change.** Everything else.

**Target design.** See [0004](adr/0004-spending-limits.md). A limit has an amount, a currency, and a period. A step sums the buyer's non-cancelled orders in the period, in that currency, and runs in `completeCartWorkflow.hooks.validate`. Over the limit, checkout either fails or needs approval, by tenant setting. A store route returns remaining spend for display.

**Porting checklist.**
- [ ] Settings: default period, week start, time zone, over-limit action.
- [ ] Pure helper for period boundaries in `src/shared/utils/` with unit tests.
- [ ] Spend query step and validate hook.
- [ ] Store route for remaining spend; spec first.

## Approvals and cart lock
**What it does.** A buyer requests approval for a cart. The company admin and, optionally, a merchant "sales manager" approve or reject it. While pending, the cart can't change or complete.

**Evidence.**
- Models `backend/modules/approval/models/`: `approval_settings` (`company_id`, `requires_admin_approval`, `requires_sales_manager_approval`, both default `false`), `approval` (`cart_id`, `type`, `status`, `created_by`, `handled_by`), `approval_status` (`cart_id`, `status`).
- Links: cart to approvals (list, cascade delete), cart to approval status.
- Workflows `backend/workflows/approval/**`. `createApprovalStep` creates one approval per enabled type and refuses if the cart is already pending or approved.
- Routes: `POST /store/carts/:id/approvals`, `GET /store/approvals`, `POST /store/approvals/:id` (admin type only), `GET /admin/approvals`, `POST /admin/approvals/:id`.
- Lock: `validate` hooks on `addToCartWorkflow`, `updateCartWorkflow`, and `completeCartWorkflow` throw while any approval is pending.

**Problems.**
- "Approval required" is decided in `storefront/modules/checkout/components/payment-button/index.tsx`, which shows a request-approval button instead of the pay button. The server only blocks *pending* carts. A cart for a company that requires approval completes through the API if nobody ever requested approval.
- After approval the lock lifts. The buyer can add items or change quantities and then complete.
- The lock doesn't cover `updateLineItemInCartWorkflow`, `updateCartPromotionsWorkflow`, or `addShippingMethodToCartWorkflow`, which all have `validate` hooks in 2.21.2. Deleting a line item runs `deleteLineItemsWorkflow`, which has no hooks at all.
- Found by reading the code: `POST /store/carts/:id/approvals` doesn't check that the caller owns the cart. `POST /store/approvals/:id` doesn't check that the approval's cart belongs to the caller's company. Its body validator is `status: z.string()`.
- `POST /admin/approvals/:id` lets any admin user decide any approval type.
- Store settings route calls `updateApprovalSettingsWorkflow.run()` without the request container (`backend/api/store/companies/[id]/approval-settings/route.ts`) (effect not tested; this route is rebuilt, not ported).
- `GET /store/approvals` and `GET /admin/approvals` do filtering and aggregation in the route handler with loose types.
- Compensation gaps: `createApprovalStatusStep` deletes the status on rollback even when it only updated an existing one. `updateApprovalStep` rejects sibling approvals but its compensation only restores the one it was called for.
- Two fixed approver types, one approver each, no thresholds, no expiry, no events.

**Keep.** Approval requests linked to the cart, enforced through core cart workflow `validate` hooks.

**Change.** Policies, server-side "required" check, snapshot and invalidation, full lock coverage, ownership checks, events.

**Target design.** See [0005](adr/0005-approvals.md). A policy (tenant default, company override) decides whether a cart needs approval: always, over a total, or over the spending limit. The request stores a snapshot hash of the cart. `completeCartWorkflow.hooks.validate` requires an approved request whose snapshot matches the cart. Every cart mutation is refused while a request is pending, and any mutation after approval marks the approval stale.

**Porting checklist.**
- [ ] Policy settings and per-company override; migration.
- [ ] Approval request model with snapshot hash, decision records, expiry.
- [ ] Hooks on every cart workflow with a `validate` hook (the list in `docs/architecture.md`), plus middleware on `DELETE /store/carts/:id/line-items/:line_id`.
- [ ] Ownership and approver checks via the company guard.
- [ ] Event schemas: `approval-request.created`, `approval-request.approved`, `approval-request.rejected`, `approval-request.invalidated`, `approval-request.expired`.
- [ ] Integration test per cart route.

## Quotes and messages
**What it does.** A buyer turns a cart into a request for quote. The merchant edits prices and quantities, sends the quote, and the buyer accepts or rejects it. Both sides can post messages.

**Evidence.**
- Models `backend/modules/quote/models/`: `quote` (`status`: `pending_merchant`, `pending_customer`, `accepted`, `customer_rejected`, `merchant_rejected`; `customer_id`, `draft_order_id`, `order_change_id`, `cart_id`), `message` (`text`, `item_id`, `admin_id`, `customer_id`).
- Links: `backend/links/quote-links.ts` uses `MedusaModule.setCustomLink` for read-only links to order, cart, order change, user, and customer.
- `createRequestForQuoteWorkflow` copies the cart into a draft order with `createOrdersWorkflow` (`is_draft_order: true`), starts an order edit with `beginOrderEditOrderWorkflow`, then creates the quote.
- Merchant edits use the native order edit admin SDK (`backend/admin/hooks/api/quotes.tsx`). `POST /admin/quotes/:id/send` sets `pending_customer`.
- `customerAcceptQuoteWorkflow` checks the status is `pending_customer`, sets `accepted`, runs `confirmOrderEditRequestWorkflow`, then a custom `updateOrderWorkflow` that sets `is_draft_order: false` and `status: pending`.

**Problems.**
- Acceptance skips `convertDraftOrderWorkflow`. In 2.21.2 and 2.22.0 that workflow takes a lock, refreshes tax lines, reserves inventory, emits `reservation-item.created` and `order.placed`, then releases the lock (`core-flows/dist/draft-order/workflows/convert-draft-order.js`). The starter does none of this, so accepted quotes hold no stock and fire no order event.
- 2.22.0 adds backorder support to that workflow: for items added through an order edit with `allow_backorder`, it passes `allow_backorder` to the inventory reservation. That lets a merchant quote out-of-stock items, but only if acceptance goes through `convertDraftOrderWorkflow` *(verify with an integration test)*.
- `backend/workflows/order/steps/update-order.ts` calls `updateOrders(id, rest as any)`, and its compensation resolves the order module as `any` and calls `updateOrder` (singular) with an array (failure mode not tested; this step is replaced by `convertDraftOrderWorkflow`).
- Found by reading the code: `accept`, `reject`, `preview`, and `messages` routes look up the quote by ID only. `customerAcceptQuoteWorkflow` receives `customer_id` but never compares it with the quote. `POST /store/quotes` takes any `cart_id` without checking the caller owns the cart.
- `customerRejectQuoteWorkflow` and `merchantSendQuoteWorkflow` don't check the current status, so an accepted quote can be rejected or re-sent.
- No company link, so colleagues can't see each other's quotes.
- No expiry, no events, and the source cart is left as is.

**Keep.** Draft order plus order edit as the quote body, the thin quote module, messages, and the admin manage screen's use of the native order edit SDK.

**Change.** Acceptance through `convertDraftOrderWorkflow`, ownership and company scoping, one state machine step, expiry, events, `defineLink` with `readOnly: true` (supported in 2.21.2 `utils/dist/modules-sdk/define-link.js`) instead of `setCustomLink`.

**Target design.** See [0006](adr/0006-quotes-on-draft-orders.md). Allowed transitions: `pending_merchant → pending_customer → accepted | customer_rejected`, `pending_merchant | pending_customer → merchant_rejected`, `customer_rejected → pending_merchant` (buyer revises), any open state → `expired`. Acceptance confirms the order edit, then converts the draft order. The source cart is marked used.

**Porting checklist.**
- [ ] Quote and message models with `company_id`, `expires_at`; migration.
- [ ] State machine step with a transition table and unit tests.
- [ ] RFQ workflow with cart ownership check and company link.
- [ ] Accept workflow: validate, confirm edit, convert draft order. Integration test for reservations and `order.placed`.
- [ ] Expiry job.
- [ ] Event schemas: `quote.requested`, `quote.sent`, `quote.accepted`, `quote.rejected`, `quote.expired`, `quote-message.created`.

## Bulk add and quick order
**What it does.** `POST /store/carts/:id/line-items/bulk` adds several variants at once. The storefront shows a variant matrix with quantities.

**Evidence.**
- Route `backend/api/store/carts/[id]/line-items/bulk/route.ts` passes the items to native `addToCartWorkflow`.
- Validator `backend/api/store/carts/validators.ts`: `quantity: z.number()`.
- Storefront: product variants table and bulk quantity components, wired through `storefront/lib/context/cart-context.tsx`.

**Problems.**
- Zero, negative, and fractional quantities pass validation.
- The bulk route has no authentication. Native cart routes don't either: core only authenticates `/store/carts/:id/customer`, and the cart ID works as the access token. Our bulk route is company-scoped, so it requires a signed-in customer and checks the cart is theirs.
- No SKU entry, CSV upload, or reorder from a past order.

**Keep.** Calling native `addToCartWorkflow` with many items.

**Change.** Strict validation and quantity rules, plus the new quick order flows. See [0007](adr/0007-bulk-and-quick-order.md).

**Porting checklist.**
- [ ] Validator: positive integers, max items per request (setting).
- [ ] SKU resolution step, CSV parse step with a row-level report, reorder step.
- [ ] Spec and integration tests.

## Pricing, promotions, free shipping, search
- **Pricing and promotions: reuse.** The starter adds no pricing code. Company to customer group to native price lists and promotions covers it. Price `min_quantity` and `max_quantity` give quantity tiers.
- **Free-shipping progress: skip.** `backend/api/store/free-shipping/*` reads shipping options with an `item_total` rule and computes progress. It casts the cart `as any` and has no auth. Revisit in Phase 2.
- **Search: reuse native.** `backend/search/*` uses 2.21's `defineSearchIndex`. Our choice is in the plugin shortlist.

## Admin UI
**What it does.** Three admin routes: Companies (with employee, approval settings, and customer group drawers), Quotes (detail, messages, and manage via the order edit SDK), and Approvals. No widgets.

**Problems.** 27 vendored dashboard component files under `backend/admin/components/`. Hardcoded "USD" fallback in four files (`routes/companies/[companyId]/page.tsx`, the two employee forms, `routes/quotes/[quoteId]/page.tsx`). Loose types in the data hooks.

**Plan.** Each plugin ports its own screens. Replace vendored components with `@medusajs/ui` where it has an equivalent. Use the store's default currency.

## Storefront B2B pages
**What it does.** Account pages for company, employees, approvals, quotes, orders, addresses. Checkout adds a company step, the approval-gated payment button, a request-quote prompt, and an approval banner.

**Problems.** Business rules computed in the client: `storefront/lib/util/get-cart-approval-status.ts`, `check-spending-limit.ts`, company resolution in `lib/data/cart.ts`, signup orchestration in `lib/data/customer.ts`.

**Plan.** Port the layouts into `apps/web` as reference. Every decision comes from a store route ([0008](adr/0008-business-rules-in-the-backend.md)). Drop `@vercel/analytics`.

## How we port code
1. **Spec first.** Write the OpenAPI operations and event schemas before porting the code behind them.
2. **Tests first for the fixed behaviour.** For each problem listed above, write the failing test, then port and fix.
3. **Licence.** Files copied in substance keep the starter's MIT notice in a `THIRD_PARTY_NOTICES` file in the plugin. Code rewritten from scratch doesn't need it.
4. **Retype.** No `any`, no `as unknown as`. Enum fields use the model's own type. Query results get a local type.
5. **Conventions.** Routes validate and delegate. Steps return `StepResponse` and have compensation. Failures throw `MedusaError`. Migrations are generated fresh in each plugin.
6. **Review.** Each ported area is one PR, under about 400 changed lines, with the porting checklist in the description.
