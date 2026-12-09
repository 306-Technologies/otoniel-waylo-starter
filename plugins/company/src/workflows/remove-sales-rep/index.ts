import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
  deleteSalesRepAssignmentStep,
  type RemoveSalesRepInput,
} from "./steps/delete-sales-rep-assignment"

// Takes an admin user off a company's sales reps.
export const removeSalesRepWorkflow = createWorkflow(
  "remove-sales-rep",
  function (input: RemoveSalesRepInput) {
    return new WorkflowResponse(deleteSalesRepAssignmentStep(input))
  }
)
