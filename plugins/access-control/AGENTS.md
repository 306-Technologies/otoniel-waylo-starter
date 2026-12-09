# plugins/access-control: admin roles and permissions

Owns the `accessControl` module (`access_role`, `access_role_permission`, `access_user_role`) and the guard on every `/admin/*` request. Contract: the `Access Control` operations in `docs/specs/openapi/`. Design: ADR 0015. How features declare access: `docs/conventions/access.md`.

## Rules
- `src/access/areas.ts` is the catalog. Every admin route and page of a Waylo Commerce plugin belongs to a named area; `__tests__/coverage.unit.spec.ts` fails if one falls to `other`.
- Write methods need `edit`, `DELETE` needs `delete`, on the most specific matching pattern. Reads need `view` only in `restrict_reads` areas. The guard matches the parsed pathname, lower-cased and slash-collapsed, because Express routes on that and case-insensitively. A path it can't place is refused (fail closed).
- Super Admin only, for users and secret keys alike: `SUPER_ADMIN_ROUTES` (roles, password resets, `/admin/rbac`) and writes in `super_admin_writes` areas (API keys, workflow runs). Each is a way to become a Super Admin. Anything that hands out tokens or runs arbitrary input belongs here or in `restrict_reads`.
- The store always keeps a Super Admin: role changes check it under a lock, and `refuse-deleting-last-super-admin` guards `DELETE /admin/users/:id`. Rows for deleted users don't count, and `user.deleted` removes them.
- No role means the system `Viewer` role. While no role rows exist (fresh install) only the earliest-created user is a Super Admin. A deleted user's token grants nothing.
- System roles keep their names: the fallback is found by name.

## Admin screens
- Settings → Roles & Permissions (`src/admin/routes/settings/access-control`): roles and users, create/edit in `@create` and `@[id]/edit` modals, user roles in the `@users/[id]` drawer.
- Saving a role keeps the existing keys of every area whose level wasn't changed (`nextRolePermissions`), so a role with partial keys made through the API is never widened.
- `src/admin/lib/page-guard.ts` hides links and pages with `canViewPage`, from a `login.after` widget that loads at boot. Convenience only; the API guard enforces.

## Gotchas
- The page guard patches `history` and reads dashboard DOM (`aside`, `div.py-3` groups, the `/app` prefix). Recheck it on every Medusa upgrade; nothing fails when it stops hiding.
- Medusa core already has a module named `rbac` and `/admin/rbac` routes (Enterprise, 0011). Don't reuse those names.
- Access is cached per process for 30 s (`access/access-cache.ts`). Workflows clear it on this server; other servers catch up within the TTL.
- `api-key` actors skip role checks but not the Super-Admin-only list. Unauthenticated admin routes (invite accept) have no `auth_context` and pass through.
- Turning on `restrict_reads` for an existing area takes reads away from roles that relied on open reads. Add a module migration that grants the area's `view` to the roles that had it in practice (`Migration20261123120000` does this for `company_credit`, from `companies:view` and its own `edit` or `delete`).
- The seed runs as a migration script once (every existing user becomes a Super Admin on upgrade), and again for each `user.created`, where it only assigns the earliest user while nobody holds a role.
- The delete-user guard runs outside the role lock, so a delete racing a demotion could still leave no Super Admin *(verify, accepted)*.
- New areas aren't added to seeded roles on upgrade; only Super Admins get them until a merchant edits their roles.
