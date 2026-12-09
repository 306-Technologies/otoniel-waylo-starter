# 0003: Company membership and buyer roles are server-side data

Status: proposed
Date: 2026-10-19

## Context
In the B2B Starter (paths relative to `apps/backend/src`):
- A buyer's role is stored twice: `employee.is_admin` and `user_metadata.role = "company_admin"` on the buyer's `emailpass` provider identity (`workflows/employee/steps/set-admin-role.ts`). Buyers who sign in another way never get the role.
- `api/middlewares/ensure-role.ts` checks the role but not that the caller belongs to the company in the URL, and lets anyone through when the company has no employees. Found by reading the code.
- Setting `is_admin` to true on update never adds the role. The add step's compensation receives the wrong input. Removing the role throws if there is no `emailpass` identity.
- Carts are linked to a company from client-supplied `metadata.company_id` (`workflows/hooks/cart-created.ts`). Orders are linked in a `createOrderWorkflow` hook, which 2.21.2 checkout doesn't run (`completeCartWorkflow` uses `createOrdersStep`).
- Signup (customer, then company, then employee) is orchestrated by the storefront and swallows employee errors. Invites aren't implemented.
- Admin RBAC in Medusa 2.21 (`MEDUSA_FF_RBAC`) covers admin users only, so it cannot model buyers. It is also proprietary Enterprise Edition code (see 0011).

## Decision
- Keep the starter's pattern of an `employee` record linked 1:1 to a native customer, and a company linked 1:1 to a native customer group.
- Buyer roles are a field on the employee, owned by the `company` plugin. That is the only source of truth.
  - Default roles: `owner` (everything, including billing and terms), `admin` (manage company, employees, settings; approve), `buyer` (shop, request approval and quotes), `viewer` (read company orders and quotes). Approving is a permission (`approve`), not a role. Amended 2026-10-20 to match the Phase 1 role set.
  - The permission list per role is a tenant setting with those defaults. A company must always have at least one `owner`.
- Membership guard: middleware on every company-scoped store route resolves the caller's employee from `auth_context.actor_id`, rejects with 404 if the resource belongs to another company, and with 403 if the role lacks the permission. Resources reached by their own ID (approvals, quotes, carts) are checked through their company link.
- The cart's company is set in `createCartWorkflow.hooks.cartCreated` from the signed-in customer's employee record, and re-resolved in `transferCartCustomerWorkflow`. Client metadata is ignored.
- The order's company is copied from the cart's company link by an idempotent `order.placed` subscriber. Draft orders created for quotes are linked when the quote is created.
- Company signup is one backend workflow (customer, company, customer group, admin employee) with compensation. Whether new companies need merchant approval is a tenant setting, default `false`.
- Invites are a workflow: an admin invites by email, the invitee accepts with a single-use token (expiry is a tenant setting, default 7 days), and is created or linked as a customer with the invited role.

Rejected:
- Roles in auth `user_metadata`: tied to one auth provider and not queryable with the company.
- Medusa admin RBAC for buyers: admin-only, and Enterprise Edition.
- Trusting the storefront to send the company: any client can lie, and Waylo AI and integrations use the same API.

## Consequences
- The membership guard is on the path of every company-scoped route, so it has its own unit tests and an integration test per route for cross-company access.
- A customer belongs to at most one company in Phase 1. Buyers who work for several companies need separate accounts until that is revisited.
- Merchant-side permissions (sales reps, account managers) are not in Phase 1. Native admin RBAC needs a Medusa commercial agreement (0011), so they would be our own build.
- Follow-up: migrate no data from the starter; we start fresh.
- We know it works when a buyer from company A gets 404 on every company B resource, and `metadata.company_id` on a cart has no effect.
