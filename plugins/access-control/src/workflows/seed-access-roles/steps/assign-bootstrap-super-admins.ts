import { Modules } from "@medusajs/framework/utils"
import type { IUserModuleService } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { SUPER_ADMIN_ROLE } from "../../../access/permissions"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export type AssignBootstrapSuperAdminsStepInput = {
  user_ids?: string[]
}

// Only while nobody holds any role: on upgrade every existing admin becomes a
// Super Admin, keeping the access they had, and on a fresh install the first
// user does. Once anyone holds a role this does nothing.
export const assignBootstrapSuperAdminsStep = createStep(
  "assign-bootstrap-super-admins",
  async (input: AssignBootstrapSuperAdminsStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const [anyAssignment] = await service.listAccessUserRoles(
      {},
      { take: 1, select: ["id"] }
    )
    const [superAdmin] = await service.listAccessRoles(
      { name: SUPER_ADMIN_ROLE, is_system: true },
      { select: ["id"] }
    )
    if (anyAssignment || !superAdmin) {
      return new StepResponse([], [])
    }

    const users = await container
      .resolve<IUserModuleService>(Modules.USER)
      .listUsers(
        {},
        input.user_ids
          ? { select: ["id"], take: 1, order: { created_at: "ASC" } }
          : { select: ["id"] }
      )
      .then((rows) =>
        input.user_ids ? rows.filter((row) => input.user_ids?.includes(row.id)) : rows
      )
    if (!users.length) {
      return new StepResponse([], [])
    }

    const created = await service.createAccessUserRoles(
      users.map((user) => ({
        user_id: user.id,
        role_id: superAdmin.id,
        assigned_by: null,
      }))
    )
    const ids = created.map((row) => row.id)

    return new StepResponse(ids, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .deleteAccessUserRoles(ids)
  }
)
