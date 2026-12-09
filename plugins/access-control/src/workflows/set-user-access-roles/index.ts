import {
  acquireLockStep,
  releaseLockStep,
} from "@medusajs/medusa/core-flows"
import {
  createWorkflow,
  transform,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import { setUserAccessRolesStep } from "./steps/set-user-access-roles"
import { validateUserAccessRolesStep } from "./steps/validate-user-access-roles"

export type SetUserAccessRolesWorkflowInput = {
  user_id: string
  role_ids: string[]
  assigned_by: string | null
}

const LOCK_KEY = "access-control:user-roles"

// Replaces an admin user's roles. Refused if no existing user would be left
// holding a Super Admin role, so the store can't lock itself out. The lock
// stops two Super Admins demoting each other at once.
export const setUserAccessRolesWorkflow = createWorkflow(
  "set-user-access-roles",
  function (input: SetUserAccessRolesWorkflowInput) {
    acquireLockStep({ key: LOCK_KEY, timeout: 5, ttl: 30 })
    const validated = validateUserAccessRolesStep(input)
    setUserAccessRolesStep(
      transform({ validated, input }, ({ validated, input }) => ({
        user_id: validated.user_id,
        role_ids: validated.role_ids,
        assigned_by: input.assigned_by,
      }))
    )
    clearAccessCacheStep()
    releaseLockStep({ key: LOCK_KEY })

    return new WorkflowResponse(validated)
  }
)
