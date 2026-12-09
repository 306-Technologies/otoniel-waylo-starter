import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { deleteUserSalesRepAssignmentsStep } from "./steps/delete-user-sales-rep-assignments"

// Takes a deleted admin user off every company's sales reps, so rep lists
// don't keep rows with no user. Safe to run again.
export const removeUserSalesRepsWorkflow = createWorkflow(
  "remove-user-sales-reps",
  function (input: { user_id: string }) {
    return new WorkflowResponse(deleteUserSalesRepAssignmentsStep(input))
  }
)
