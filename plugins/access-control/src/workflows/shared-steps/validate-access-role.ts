import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { unknownPermissionKeys } from "../../access/permissions"
import { ACCESS_CONTROL_MODULE } from "../../modules/access-control"
import type AccessControlModuleService from "../../modules/access-control/service"

export type ValidateAccessRoleStepInput = {
  id?: string
  name?: string
  permissions?: string[]
}

export const validateAccessRoleStep = createStep(
  "validate-access-role",
  async (input: ValidateAccessRoleStepInput, { container }) => {
    const unknown = unknownPermissionKeys(input.permissions ?? [])
    if (unknown.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `Unknown permissions: ${unknown.join(", ")}`
      )
    }

    if (input.name) {
      const service =
        container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
      const [clash] = await service.listAccessRoles({ name: input.name })
      if (clash && clash.id !== input.id) {
        throw new MedusaError(
          MedusaError.Types.DUPLICATE_ERROR,
          `A role named "${input.name}" already exists.`
        )
      }
    }

    return new StepResponse(undefined)
  }
)
