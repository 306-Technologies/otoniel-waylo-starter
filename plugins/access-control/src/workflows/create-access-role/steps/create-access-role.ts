import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export type CreateAccessRoleStepInput = {
  name: string
  description?: string | null
}

export const createAccessRoleStep = createStep(
  "create-access-role",
  async (input: CreateAccessRoleStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const role = await service.createAccessRoles({
      name: input.name,
      description: input.description ?? null,
    })

    return new StepResponse({ id: role.id }, role.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }

    await container
      .resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      .deleteAccessRoles(id)
  }
)
