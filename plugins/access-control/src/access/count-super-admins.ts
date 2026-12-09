import type { MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { ACCESS_CONTROL_MODULE } from "../modules/access-control"
import type AccessControlModuleService from "../modules/access-control/service"
import { superAdminsAfterChange } from "./role-rules"

// How many existing users would hold a Super Admin role if `user_id` held
// exactly `next_role_ids`. Pass `[]` for a user about to be deleted.
export async function countSuperAdminsAfterChange(
  container: MedusaContainer,
  { user_id, next_role_ids }: { user_id: string; next_role_ids: string[] }
): Promise<number> {
  const service =
    container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
  const superAdminRoleIds = (
    await service.listAccessRoles({ is_super_admin: true }, { select: ["id"] })
  ).map((role) => role.id)
  const assignments = await service.listAccessUserRoles(
    { role_id: superAdminRoleIds },
    { select: ["user_id", "role_id"] }
  )
  const holders = await container
    .resolve(Modules.USER)
    .listUsers(
      { id: [...new Set(assignments.map((row) => row.user_id))] },
      { select: ["id"] }
    )

  return superAdminsAfterChange({
    assignments: assignments.map((row) => ({
      user_id: row.user_id,
      role_id: row.role_id,
    })),
    super_admin_role_ids: superAdminRoleIds,
    existing_user_ids: holders.map((holder) => holder.id),
    user_id,
    next_role_ids,
  })
}
