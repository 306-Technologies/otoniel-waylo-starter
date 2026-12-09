# 0015: Admin access control is our own plugin

Status: proposed
Date: 2026-11-09

## Context
- Merchants need staff who can do some things in the admin but not others: a sales rep who handles companies and quotes, a warehouse user who only touches inventory.
- Medusa's own admin RBAC is Enterprise Edition (0011), so we can't use or adapt it. 0011 left merchant staff permissions out of Phase 1. This brings them in.
- Medusa core registers a module called `rbac` and routes under `/admin/rbac` for its Enterprise feature. Our names must not collide with them.
- The dashboard is upstream and can't be patched. Its pages read across areas (an order page loads customers, products and regions).

## Decision
- `@waylo-commerce/access-control` is a core plugin (0013) with module `accessControl`: roles (`access_role`), their permission keys (`access_role_permission`) and user assignments (`access_user_role`).
- Permissions are `<area>:view|edit|delete`. Areas are a catalog in code (`src/access/areas.ts`), each with its admin API route patterns and dashboard page patterns. Roles hold keys; the catalog maps keys to routes.
- One middleware on `/admin/*` decides every admin request after Medusa authenticates it, on the parsed pathname (so an absolute-form request target is matched like any other). `POST` (and any other write method) needs `edit` and `DELETE` needs `delete` on the most specific matching area. `GET` needs `view` only in areas marked `restrict_reads` (API keys, invites, notifications, workflows, search), because dashboard pages read across areas. Any other admin path falls to the `other` area; a path the guard can't place is refused.
- `delete` covers `DELETE` requests. Native batch routes that delete through `POST` (`/admin/products/batch`) need only `edit`.
- Some actions are for Super Admins only, because each one is a way to become one: managing roles, writing API keys (a secret key isn't limited by roles), running workflows, and resetting another user's password (the response carries the reset token). No role can grant these. A Super Admin role has every permission and can't be edited or deleted.
- The store always keeps a Super Admin. A role change that would leave no existing user holding one is refused, under a lock. Only a Super Admin can delete a Super Admin's account, and never the last one. A deleted user's roles are removed, and their still-valid token grants nothing.
- System roles are seeded: Super Admin, Manager (everything but settings), Viewer (read everything but settings). A user with no role gets Viewer.
- Bootstrap: on upgrade the migration script makes every existing admin a Super Admin, so nobody loses access. On a fresh install the earliest-created admin user becomes Super Admin, and is treated as one while nobody holds any role yet.
- Secret API keys (`api-key` actors) are not limited by roles, except that they can't reach Super-Admin-only actions. Only Super Admins create them.
- Every Waylo Commerce feature declares its access: an admin route or page gets a named area in the catalog. A unit test fails when a plugin's admin route or page lands in `other`.

Rejected:
- Medusa Enterprise RBAC: needs a commercial agreement (0011).
- Checking reads everywhere: breaks dashboard pages that read across areas, and hiding a page already stops casual reads.
- Areas declared inside each plugin and collected at boot: more moving parts for one list that changes rarely. The coverage test keeps the single catalog complete.

## Consequences
- 0011's "every admin user can do everything" no longer holds once a merchant assigns roles.
- Any admin user can read most admin data through the API. Roles stop changes, hide pages, and guard the restricted areas. Data that must be hidden from some staff needs `restrict_reads` on its area.
- Writing views and layouts falls to `other`, so it needs `other:edit`.
- Access is cached per server for 30 seconds. A role change applies at once on the server that made it and within 30 seconds on others.
- A new area is granted to no seeded role except Super Admin. Merchants add it to their roles.
- Merchant-specific admin routes in a project (not a Waylo Commerce plugin) fall to `other` unless the catalog grows a way to extend it *(verify, follow-up)*.
- The admin screens for roles and users ship under Settings → Roles & Permissions. A client-side guard hides links and pages the user can't open; it reads the dashboard's DOM, so it is convenience only and is rechecked on Medusa upgrades.
- We know it works when a Viewer gets `403` on `POST /admin/companies` and `GET /admin/api-keys`, and the coverage test fails on a plugin route without an area.
