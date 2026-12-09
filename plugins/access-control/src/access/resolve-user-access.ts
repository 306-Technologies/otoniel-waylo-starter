import type { UserAccess } from "./types"

export type RoleWithPermissions = {
  id: string
  name: string
  is_super_admin: boolean
  permissions: string[]
}

// `bootstrap` is true only for the earliest admin user while nobody holds any
// role: a fresh install before the first assignment. That user is a Super
// Admin then, so the store can't be locked out.
export function resolveUserAccess({
  user_id,
  assigned,
  fallback,
  bootstrap,
}: {
  user_id: string
  assigned: RoleWithPermissions[]
  fallback: RoleWithPermissions | null
  bootstrap: boolean
}): UserAccess {
  const uses_fallback_role = !assigned.length
  const roles = uses_fallback_role && fallback ? [fallback] : assigned

  return {
    user_id,
    is_super_admin:
      (uses_fallback_role && bootstrap) ||
      roles.some((role) => role.is_super_admin),
    granted: [...new Set(roles.flatMap((role) => role.permissions))],
    roles: roles.map(({ id, name, is_super_admin }) => ({
      id,
      name,
      is_super_admin,
    })),
    uses_fallback_role,
  }
}
