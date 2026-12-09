import {
  createWorkflow,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { createSalesRepAssignmentStep } from "./steps/create-sales-rep-assignment"
import {
  validateSalesRepAssignmentStep,
  type AssignSalesRepInput,
} from "./steps/validate-sales-rep-assignment"

// Makes an admin user one of a company's sales reps. A company can have
// several reps and a rep several companies.
export const assignSalesRepWorkflow = createWorkflow(
  "assign-sales-rep",
  function (input: AssignSalesRepInput) {
    validateSalesRepAssignmentStep(input)

    return new WorkflowResponse(createSalesRepAssignmentStep(input))
  }
)
