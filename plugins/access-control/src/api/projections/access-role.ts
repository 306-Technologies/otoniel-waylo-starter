import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import type { AccessRole } from "@waylo-commerce/types"

export const accessRoleFields = [
  "id",
  "name",
  "description",
  "is_super_admin",
  "is_system",
  "created_at",
  "updated_at",
  "permissions.permission",
  "users.id",
]

type AccessRoleRow = {
  id: string
  name: string
  description: string | null
  is_super_admin: boolean
  is_system: boolean
  created_at: Date | string
  updated_at: Date | string
  permissions: { permission: string }[] | null
  users: { id: string }[] | null
}

const toAccessRole = (row: AccessRoleRow): AccessRole => ({
  id: row.id,
  name: row.name,
  description: row.description,
  is_super_admin: row.is_super_admin,
  is_system: row.is_system,
  permissions: (row.permissions ?? []).map((entry) => entry.permission).sort(),
  user_count: (row.users ?? []).length,
  created_at: new Date(row.created_at).toISOString(),
  updated_at: new Date(row.updated_at).toISOString(),
})

export async function listAccessRoles(
  container: MedusaContainer,
  filters: { id?: string },
  pagination: { skip: number; take?: number; order?: Record<string, string> }
): Promise<{ access_roles: AccessRole[]; count: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "access_role",
    fields: accessRoleFields,
    filters,
    pagination: {
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { created_at: "ASC" },
    },
  })
  const rows: AccessRoleRow[] = data

  return {
    access_roles: rows.map(toAccessRole),
    count: metadata?.count ?? rows.length,
  }
}

export async function retrieveAccessRole(
  container: MedusaContainer,
  id: string
): Promise<AccessRole> {
  const {
    access_roles: [role],
  } = await listAccessRoles(container, { id }, { skip: 0, take: 1 })

  if (!role) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Role with id ${id} was not found`
    )
  }

  return role
}
