import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { IUserModuleService } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { countSuperAdminsAfterChange } from "../../../access/count-super-admins"
import { ACCESS_CONTROL_MODULE } from "../../../modules/access-control"
import type AccessControlModuleService from "../../../modules/access-control/service"

export type ValidateUserAccessRolesStepInput = {
  user_id: string
  role_ids: string[]
}

export const validateUserAccessRolesStep = createStep(
  "validate-user-access-roles",
  async (input: ValidateUserAccessRolesStepInput, { container }) => {
    const service =
      container.resolve<AccessControlModuleService>(ACCESS_CONTROL_MODULE)
    const users = container.resolve<IUserModuleService>(Modules.USER)

    const [user] = await users.listUsers({ id: input.user_id }, { select: ["id"] })
    if (!user) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `User with id ${input.user_id} was not found`
      )
    }

    const roleIds = [...new Set(input.role_ids)]
    const roles = roleIds.length
      ? await service.listAccessRoles({ id: roleIds }, { select: ["id"] })
      : []
    if (roles.length !== roleIds.length) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "One or more roles don't exist."
      )
    }

    const remaining = await countSuperAdminsAfterChange(container, {
      user_id: input.user_id,
      next_role_ids: roleIds,
    })
    if (remaining === 0) {
      throw new MedusaError(
        MedusaError.Types.NOT_ALLOWED,
        "At least one user must keep the Super Admin role."
      )
    }

    return new StepResponse({ user_id: input.user_id, role_ids: roleIds })
  }
)
