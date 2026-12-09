import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import type { AccessUser } from "@waylo-commerce/types"

export const accessUserFields = ["id", "email", "first_name", "last_name"]

type UserRow = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
}

type AssignmentRow = { user_id: string; role_id: string }

export async function listAccessUsers(
  container: MedusaContainer,
  filters: { id?: string },
  pagination: { skip: number; take?: number; order?: Record<string, string> }
): Promise<{ users: AccessUser[]; count: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "user",
    fields: accessUserFields,
    filters,
    pagination: {
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { email: "ASC" },
    },
  })
  const users: UserRow[] = data

  const { data: assignmentData } = await query.graph({
    entity: "access_user_role",
    fields: ["user_id", "role_id"],
    filters: { user_id: users.map((user) => user.id) },
  })
  const assignments: AssignmentRow[] = assignmentData

  const roleIds = new Map<string, string[]>()
  for (const row of assignments) {
    roleIds.set(row.user_id, [...(roleIds.get(row.user_id) ?? []), row.role_id])
  }

  return {
    users: users.map((user) => ({
      id: user.id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role_ids: roleIds.get(user.id) ?? [],
    })),
    count: metadata?.count ?? users.length,
  }
}

export async function retrieveAccessUser(
  container: MedusaContainer,
  id: string
): Promise<AccessUser> {
  const {
    users: [user],
  } = await listAccessUsers(container, { id }, { skip: 0, take: 1 })

  if (!user) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `User with id ${id} was not found`
    )
  }

  return user
}
