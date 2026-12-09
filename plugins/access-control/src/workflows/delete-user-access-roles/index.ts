import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import { deleteUserAccessRolesStep } from "./steps/delete-user-access-roles"

// Removes a deleted admin user's roles so they don't count as a Super Admin
// or pile up. Safe to run again.
export const deleteUserAccessRolesWorkflow = createWorkflow(
  "delete-user-access-roles",
  function (input: { user_id: string }) {
    const deleted = deleteUserAccessRolesStep(input)
    clearAccessCacheStep()

    return new WorkflowResponse(deleted)
  }
)
