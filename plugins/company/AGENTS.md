# plugins/company: companies, addresses, employees

Owns the `company` module (`company`, `company_address`, `company_credit`, `net_terms_order`, `employee`, `spending_limit`, `sales_rep_assignment`) and its links. Contract: the `Companies` operations in `docs/specs/openapi/` and `company.*` / `company-credit.*` / `employee.*` events in `docs/specs/events/`. Design: `docs/architecture.md` (company plugin) and ADR 0003.

## Data rules the database enforces
- One company per customer: `employee.customer_id` is unique among rows whose `status` isn't `removed`. A duplicate insert fails with a unique violation; workflows turn that into `already_in_company`.
- One default address per type per company: unique `(company_id, type)` where `is_default`. Clear the old default before setting a new one, in the same step.
- One company per customer group: `company.customer_group_id` is unique.

## Gotchas
- `employee.customer_id` and `company.customer_group_id` are columns with read-only links, not link tables. The links resolve from the company side only: `employees.customer.*` and `customer_group.*` work on a company or employee query, but a customer query can't reach its employee. To find a customer's company, list employees filtered by `customer_id` and a status that isn't `removed`.
- `company_address.company_id` is a plain column, not a relation, because the native address field `company` (the name on the label) would clash. Deleting a company must delete its addresses explicitly.
- Removed employees stay as rows (status `removed`), never soft-deleted, so order history keeps them. Soft-delete only happens when the company itself is deleted.
- Carts and orders link to a company through link tables (`links/company-cart.ts`, `links/company-order.ts`). Set them on the server from the signed-in customer, never from request input.
- Enum values in the models are typed from the generated spec types. Change the spec first, then the model.

## Membership and permissions
- Store routes under `/store/companies/me` get `authenticate("customer", ...)` and `loadCompanyMembership` from `src/api/middlewares.ts`. Read the result with `getRequestMembership(req)`; it is `null` when the caller has no company.
- Gate a route with `requireCompanyPermission({ permission, requireActiveCompany })`. Writes set `requireActiveCompany: true`. Use `any` for "any active employee".
- Every workflow a buyer can start runs `assertCompanyPermissionStep` first with the actor's customer id. The middleware is the early rejection; the step is the enforcement point for callers that skip routes.
- Check order is fixed: no company (404), then permission (403 `permission_denied`), then company status (400 `company_not_active`).
- Effective permissions: owners get all of them. Other roles use the tenant `company.role_permissions`, with `settings_override` replacing the list per role it names. Read tenant settings with `getB2BSettings(container)` from `@waylo-commerce/b2b-settings/settings`, never the module service.

## Buyer identity token
- `POST /store/buyer-identity/token` signs an ES256 JWT for connected services (`src/buyer-identity/`). Off, with 404s, until `BUYER_IDENTITY_PRIVATE_KEY` is set. The company module's loader validates the config at boot, so a key without `BUYER_IDENTITY_ISSUER`, or a key that isn't P-256, stops the server. Requests only ever see on or 404, never a config error (the JWKS route is public).
- Company claims (`company_id`, `employee_id`, `role`) are filled only when the employee and the company are both `active`; the two status claims are always sent. MCP clients can't mint the token (`REFUSED_WRITES` in the mcp plugin's policy).
- `GET /.well-known/jwks.json` is served from middleware, because the build skips `.well-known` route folders. The `kid` is the key's RFC 7638 thumbprint, so changing the key changes it and outstanding tokens fail (they live 15 minutes).
- Tokens can't be revoked. Company claims are a snapshot; services re-check before acting on anything that changes access.

## Admin company workflows
- Create makes the customer group first, named after the company. Group names are unique in Medusa, so a taken name gets " (2)", " (3)"... up to 50 (`companies/customer-group-name.ts`). Renaming a company renames its group the same way.
- Status changes follow `companies/status-transitions.ts`. `pending` to `active` is the approval and also emits `company.approved`.
- Delete sets employees to `removed`, soft-deletes addresses, deletes the customer group (its price lists stop applying), then soft-deletes the company. The company-order link rows stay, but reads through the link (`order.company`) skip the soft-deleted company.
- Rollback on a failed create or delete is covered by `apps/api/integration-tests/http/admin-companies.spec.ts`. Keep those tests when changing the steps.
- Address writes that take a default slot run `clearDefaultAddressesStep` first, as its own step, so a failed insert or update restores the old default. The store address routes (slice 5) reuse these workflows behind the permission step.

## Employees
- Owner rules live in `employees/owner-rules.ts` (pure, unit-tested). Order: self-change, then owner-only, then last owner. The merchant skips the first two but not the last.
- Role changes and removals hold a per-company lock (`company-employees:<company_id>`) from the rule check to the write, so two owners can't remove each other at once. Medusa's default lock provider is in-process: with more than one API instance or a separate worker, register the Redis locking provider, or the lock does nothing across processes.
- `checkEmployeeChangeStep` takes `actor_customer_id` for buyer actions (store routes): it runs the `manage_employees` permission check and requires the actor to be in the same company.
- Adding an employee joins the customer to the company's customer group; removing takes them out. Role changes don't touch the group.
- `hooks/customers-deleted.ts` marks a deleted customer's employee row `removed`. Medusa deletes the customer regardless, so a deleted last owner leaves the company with no owner; the hook logs a warning.
- An employee's `customer` is null once the customer account is deleted. Projections must handle it.
- Store routes under `/store/companies/me/...` register their permission middleware after the generic `/store/companies/me/*` entries, which authenticate and load the membership. Wrong order fails loudly ("membership was not loaded"). Store handlers pass `actor_customer_id` from `auth_context` so the workflows re-check the rules.
- Store write workflows (`store-update-company`, `store-company-addresses`) run `assertCompanyPermissionStep`, then the admin workflow with `runAsStep`, taking the company from the membership. Follow that pattern for new buyer writes rather than duplicating the admin steps.

## Signup
- `POST /store/companies` uses `authenticate(..., { allowUnregistered: true })`: a registration token (empty `actor_id`) must send `customer`; a signed-in customer must not. The client refreshes its token afterwards to get one that carries the new customer.
- `signupCompanyWorkflow` chains Medusa's `createCustomerAccountWorkflow` (token case only), `createCompanyWorkflow`, and `addEmployeeWorkflow` as owner, all with `runAsStep`, so one failure rolls back all of it. Status is `pending` when `company.signup_requires_approval` is on.
- Medusa gotcha (2.22.0): rolling back `createCustomerAccountWorkflow` leaves `customer_id` in the auth identity's `app_metadata`, because the auth update merges JSON, and the token can then never sign up again. `releaseAuthIdentityOnFailureStep` removes it. Keep it, and the rollback test that proves it, until Medusa fixes this.

## Carts, checkout, and orders
- `hooks/cart-created.ts` links a new cart to the signed-in customer's company from their employee record. Never read a company from cart input or metadata.
- `hooks/transfer-cart-customer.ts`: a company cart only moves to an active employee of that company. Unlinked carts move freely.
- `hooks/complete-cart.ts`: company buyers need `shop` in an active company; the cart's company must be theirs, and the cart must fit their spending limit. Customers without a company check out as usual. Approvals belong in this hook later.
- Orders get their company from `subscribers/order-placed-link-company.ts` (cart's company, else the buyer's), through `linkOrderToCompanyWorkflow`, which skips linked orders. `jobs/reconcile-order-companies.ts` reruns it daily for carts completed in the last 48 hours; `COMPANY_ORDER_RECONCILE=false` turns it off.
- `apps/api` has this plugin as a dev dependency so its HTTP tests can call the job. Production code in `apps/api` still doesn't import plugin implementation.

## Checks other plugins add
- Medusa allows one handler per workflow hook, and this plugin owns the add-to-cart, line item update, checkout and transfer hooks. Other plugins register their rules with `registerCheckoutCheck` and `registerCartTransferCheck` from `./cart-checks`; the hooks run them after the company rules. The registry lives on `globalThis` so every copy of the module shares it.
- `registerCartItemsCheck` runs on cart creation with items (`cart_id` null), add to cart and line item updates (`hooks/cart-items.ts`, which has no rules of its own), and at checkout for every cart before the company rules. The approval lock ignores the `complete` action; quantity rules use all three.

## Spending limits (ADR 0004)
- One row per employee per currency; no row means no limit. Setting or removing one goes through `checkEmployeeChangeStep` with `kind: "spending_limit"`, so buyers can't set their own and only owners set an owner's.
- `spending/get-employee-spending.ts` is the one spend calculation, used by the checkout hook and `GET /store/companies/me/spending`. Spend sums `summary.original_order_total` of the customer's orders in the currency, skipping `canceled` and draft orders (quotes).
- Periods are calendar boundaries at midnight in `spending.timezone` (`spending/spending-period.ts`, pure, Intl only). Keep the DST and east-of-UTC unit tests.
- The hook skips carts with `completed_at`, because a retried completion already has its order and would count it twice.
- With `require_approval`, an over-limit cart goes to the approval plugin, which registered `handlesSpendingApproval`. Without a registered handler it is refused like `block`, so checkout fails closed.

## Net terms
Design (recording, balance, settlement, checkout rules): `docs/architecture.md`, company plugin. Gotchas:
- No `company_credit` row means no net terms; no `credit_limit` means no invoice orders. The contract predates limits, so `credit_limit` and `currency_code` stay nullable and an omitted one keeps the current value.
- The `company_credit` area restricts reads. Buyers never see the limit or what's left (`GET /store/companies/me/credit`, error messages).
- The provider id `pp_invoice_waylo-pay` is a constant in `credit/pay-by-invoice.ts`; keep it in step with the preset.
- Never store the due date in order metadata: buyers set it through cart metadata.
- Checkout, settlement syncs and credit currency changes or removal share the lock `company-credit:<company_id>` (`credit/lock.ts`). It holds across processes only with Redis locking, which the preset registers when `REDIS_URL` is set.
- Medusa 2.22 runs `completeCartWorkflow.hooks.orderCreated` but leaves it out of the types; `hooks/order-created.ts` narrows it and throws at boot if an upgrade removes it.
- A refund on a fully paid order doesn't reopen it: Medusa 2.22 adds a refund credit line that lowers the order's total.
- Canceling a claim or exchange emits no order event, so the daily job is what catches it. Until it runs, that order is out of the balance and out of the open-invoice check that guards removing net terms.
- `pp_system_default` is refused at checkout outside `development` and `test`.
- Removing net terms hard-deletes the row (soft-deleting cascades up and deletes the company). Deleting a company leaves its credit row, unreachable because the routes 404.

## Sales reps
- `sales_rep_assignment` ties an admin user (`user_id`, read-only link to the user module) to a company. Unique per pair among rows not deleted. For now it only records who manages which company; it doesn't limit what the rep can see. Rep-scoped access comes next (`docs/architecture.md`).
- `POST /admin/companies/:id/draft-orders` starts a native draft order for an active employee (company default addresses, buyer's email). `planCompanyDraftOrderStep` checks the assignment first (403 `not_sales_rep`), so users without one use the native draft order routes. The order links to the company, and a `sales_rep_order` row records the rep. That row is plain columns, not a module link, because Medusa's `deleteUsersWorkflow` removes every link of a deleted user; rep attribution has to survive that. Items added later through the native edit routes are priced from the customer's groups, so company price lists apply (covered by `admin-company-draft-orders.spec.ts`). The route is in the `draft_orders` area, not `companies`.
- Spending limits and approvals run at cart checkout, so they don't apply to a rep's draft order *(verify: decide whether they should)*.
- `/admin/sales-reps*` sits in the `companies` access area. `/admin/sales-reps/me/companies` reads the caller's `actor_id`; secret API keys get an empty list.
- Soft-deleting a company cascades to its assignments (`.cascades` on the model), and restoring it brings them back. The cascade restores every soft-deleted row, so removing a rep is a hard delete; never soft-delete an assignment.
- `subscribers/user-deleted-remove-sales-reps.ts` removes a deleted admin user's assignments.

## Admin screens
- `src/admin/features/companies/` holds the data layer (`api.ts`, `query-keys.ts`, `queries.ts`, `mutations.ts`) and components. Types come from the generated contract (`AdminApiComponents`), never hand-written response shapes.
- Forms use react-hook-form with `standardSchemaResolver` and `noValidate`, so our messages show instead of the browser's.
- There is no admin route for tenant settings yet, so the settings section shows "Store default" rather than the tenant's actual values.
- Company settings use a full-page `RouteFocusModal` at `/companies/:id/edit`; company details use a drawer at `/companies/:id/edit-details`.
- Adding an employee uses a full-page `RouteFocusModal` at `/companies/:id/employees/create`, with explicit `prev` to return to the company rather than the intermediate employees path.
- Widgets: `customer.details.side.after` reads `GET /admin/customers/:id/company` (company, role and spending limits) (the employee link only resolves from the employee side, so native customer routes can't return it). `order.details.side.after` reads Medusa's own order route with `fields=company.*`, which the link table supports. The Invoice card shows on orders paid with `pp_invoice_waylo-pay` and reads the due date from `GET /admin/orders/:id/net-terms`.
- Pages use `LayoutComposer`: the list is `company.list`, the detail page `company.details` (main: general, employees) and `company.details.side` (addresses, settings), with the company as `data`. These zones are registered in `index.d.ts` for other plugins (approvals, quotes, credit) to add widgets. Keep the `LayoutComposer.Entry` ids stable: merchants' saved layouts reference them.
