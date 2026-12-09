import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { ACCESS_CONTROL_MODULE } from "../modules/access-control"
import type AccessControlModuleService from "../modules/access-control/service"
import { cacheAccess, cacheGeneration, readCachedAccess } from "./access-cache"
import { FALLBACK_ROLE } from "./permissions"
import { resolveUserAccess, type RoleWithPermissions } from "./resolve-user-access"
import type { UserAccess } from "./types"

type RoleRow = {
  id: string
  name: string
  is_super_admin: boolean
  permissions?: { permission: string }[] | null
}

const toRole = (row: RoleRow): RoleWithPermissions => ({
  id: row.id,
  name: row.name,
  is_super_admin: row.is_super_admin,
  permissions: (row.permissions ?? []).map((entry) => entry.permission),
})

export async function loadUserAccess(
  container: MedusaContainer,
  userId: string
): Promise<UserAccess> {
  const cached = readCachedAccess(userId)
  if (cached) {
    return cached
  }

  const generation = cacheGeneration()
  const service =
    container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
  const users = container.resolve(Modules.USER)

  const [[user], assignments] = await Promise.all([
    users.listUsers({ id: userId }, { select: ["id"] }),
    service.listAccessUserRoles(
      { user_id: userId },
      { relations: ["role", "role.permissions"] }
    ),
  ])
  // A deleted user's token stays valid until it expires; it grants nothing.
  if (!user) {
    return resolveUserAccess({
      user_id: userId,
      assigned: [],
      fallback: null,
      bootstrap: false,
    })
  }

  const assigned = assignments
    .map((row): RoleRow | null => row.role)
    .filter((role): role is RoleRow => !!role)
    .map(toRole)

  let fallback: RoleWithPermissions | null = null
  let bootstrap = false
  if (!assigned.length) {
    const [[fallbackRow], anyAssignment, [firstUser]] = await Promise.all([
      service.listAccessRoles(
        { name: FALLBACK_ROLE, is_system: true },
        { relations: ["permissions"] }
      ),
      service.listAccessUserRoles({}, { take: 1, select: ["id"] }),
      users.listUsers({}, { take: 1, select: ["id"], order: { created_at: "ASC" } }),
    ])
    fallback = fallbackRow ? toRole(fallbackRow) : null
    bootstrap = anyAssignment.length === 0 && firstUser?.id === userId
  }

  const access = resolveUserAccess({
    user_id: userId,
    assigned,
    fallback,
    bootstrap,
  })
  cacheAccess(access, generation)
  return access
}
