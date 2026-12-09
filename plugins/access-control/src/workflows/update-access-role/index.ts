import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import { setAccessRolePermissionsStep } from "../shared-steps/set-access-role-permissions"
import { validateAccessRoleStep } from "../shared-steps/validate-access-role"
import {
  updateAccessRoleStep,
  type UpdateAccessRoleStepInput,
} from "./steps/update-access-role"

// Renames a role or replaces its permissions. Clears the access cache so the
// change applies to the next request on this server.
export const updateAccessRoleWorkflow = createWorkflow(
  "update-access-role",
  function (input: UpdateAccessRoleStepInput) {
    validateAccessRoleStep(input)
    const role = updateAccessRoleStep(input)

    when("permissions-sent", input, (data) => !!data.permissions).then(() => {
      setAccessRolePermissionsStep(
        transform({ input }, ({ input }) => ({
          role_id: input.id,
          permissions: input.permissions ?? [],
        }))
      )
    })
    clearAccessCacheStep()

    return new WorkflowResponse(role)
  }
)
