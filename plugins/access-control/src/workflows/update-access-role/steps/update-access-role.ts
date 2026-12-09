import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export type UpdateAccessRoleStepInput = {
  id: string
  name?: string
  description?: string | null
  permissions?: string[]
}

export const updateAccessRoleStep = createStep(
  "update-access-role",
  async (input: UpdateAccessRoleStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const [role] = await service.listAccessRoles({ id: input.id })
    if (!role) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Role with id ${input.id} was not found`
      )
    }
    if (role.is_super_admin && input.permissions) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "A Super Admin role always has every permission."
      )
    }
    // The fallback role is found by its name, so system roles keep theirs.
    if (role.is_system && input.name !== undefined && input.name !== role.name) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        `"${role.name}" is a built-in role and can't be renamed.`
      )
    }

    await service.updateAccessRoles({
      id: role.id,
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined
        ? { description: input.description }
        : {}),
    })

    return new StepResponse(
      { id: role.id },
      { id: role.id, name: role.name, description: role.description }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .updateAccessRoles(previous)
  }
)
