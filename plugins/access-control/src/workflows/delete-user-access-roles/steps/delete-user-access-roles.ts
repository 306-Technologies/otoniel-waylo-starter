import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export const deleteUserAccessRolesStep = createStep(
  "delete-user-access-roles",
  async (input: { user_id: string }, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const rows = await service.listAccessUserRoles(
      { user_id: input.user_id },
      { select: ["id"] }
    )
    const ids = rows.map((row) => row.id)
    if (ids.length) {
      await service.softDeleteAccessUserRoles(ids)
    }

    return new StepResponse(ids, ids)
  },
  async (ids, { container }) => {
    if (!ids?.length) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .restoreAccessUserRoles(ids)
  }
)
