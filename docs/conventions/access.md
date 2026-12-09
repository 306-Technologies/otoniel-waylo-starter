# Access

Every feature ships with its permissions. Nobody adds them later. There are two sides, and a feature usually touches both.

## Merchant staff (admin)
Owned by `plugins/access-control` ([ADR 0015](../adr/0015-admin-access-control.md)). Roles hold `<area>:view|edit|delete` keys; a middleware on `/admin/*` checks every request.

- A new admin route or admin page belongs to a named area in `plugins/access-control/src/access/areas.ts`. Add the route prefix to `routes` and the page path to `pages` of an existing area, or add an area. The coverage test fails if it lands in `other`.
- Don't check admin permissions inside routes or steps. The middleware does it from the method: `GET` is `view`, `DELETE` is `delete`, anything else is `edit`.
- Mark an area `restrict_reads: true` when its data must be hidden from staff without `view` (tokens, secrets, logs, credentials). Otherwise any admin user can read it through the API.
- Mark it `super_admin_writes: true`, or add the route to `SUPER_ADMIN_ROUTES`, when a write could be used to gain more access: minting credentials, running arbitrary workflows, resetting someone's password, assigning roles.
- `delete` only covers `DELETE` requests. A `POST` batch route that deletes needs only `edit`; if that's too loose, give it its own pattern in a stricter area.
- A narrower path under another area's prefix needs its own pattern (`/admin/customers/:id/company*` belongs to `companies`, not `customers`). The most specific pattern wins.
- Note the area in the spec's tag or operation description when it isn't obvious.

## Buyers (store)
Owned by `plugins/company` ([ADR 0003](../adr/0003-company-membership-and-buyer-roles.md)).

- A company-scoped store route loads the membership and checks a `CompanyPermission` in middleware. The spec declares it in `x-waylo-permission`.
- Resources reached by their own id check the company through their link in a step. Another company's resource is `404`, a missing permission `403`.

## Checklist for a new feature
- Admin: area in the catalog, `pnpm --filter @waylo-commerce/access-control test:unit` passes.
- Store: `x-waylo-permission` in the spec, the permission check in middleware, a cross-company test.
- Secret API keys and Super Admins skip role checks. Never rely on the admin UI hiding something.
