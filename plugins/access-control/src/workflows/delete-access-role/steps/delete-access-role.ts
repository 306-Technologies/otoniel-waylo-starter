import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export const deleteAccessRoleStep = createStep(
  "delete-access-role",
  async (input: { id: string }, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const [role] = await service.listAccessRoles({ id: input.id })
    if (!role) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Role with id ${input.id} was not found`
      )
    }
    if (role.is_system) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `"${role.name}" is a built-in role and can't be deleted.`
      )
    }

    await service.softDeleteAccessRoles(role.id)

    return new StepResponse({ id: role.id }, role.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .restoreAccessRoles(id)
  }
)
