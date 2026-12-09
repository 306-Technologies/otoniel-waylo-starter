import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import { setAccessRolePermissionsStep } from "../shared-steps/set-access-role-permissions"
import { validateAccessRoleStep } from "../shared-steps/validate-access-role"
import { createAccessRoleStep } from "./steps/create-access-role"

export type CreateAccessRoleWorkflowInput = {
  name: string
  description?: string | null
  permissions: string[]
}

// Creates a custom role. Only Super Admins reach this (the guard refuses
// everyone else), and no custom role can be a Super Admin role.
export const createAccessRoleWorkflow = createWorkflow(
  "create-access-role",
  function (input: CreateAccessRoleWorkflowInput) {
    validateAccessRoleStep(input)
    const role = createAccessRoleStep(input)
    setAccessRolePermissionsStep(
      transform({ role, input }, ({ role, input }) => ({
        role_id: role.id,
        permissions: input.permissions,
      }))
    )
    clearAccessCacheStep()

    return new WorkflowResponse(role)
  }
)
