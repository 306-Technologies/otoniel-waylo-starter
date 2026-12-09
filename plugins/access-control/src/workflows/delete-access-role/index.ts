import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { clearAccessCacheStep } from "../shared-steps/clear-access-cache"
import { deleteAccessRoleStep } from "./steps/delete-access-role"

// Deletes a custom role. Its users fall back to the Viewer role unless they
// hold another one.
export const deleteAccessRoleWorkflow = createWorkflow(
  "delete-access-role",
  function (input: { id: string }) {
    const deleted = deleteAccessRoleStep(input)
    clearAccessCacheStep()

    return new WorkflowResponse(deleted)
  }
)
