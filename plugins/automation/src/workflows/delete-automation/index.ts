import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteAutomationStep } from "./steps/delete-automation"

// Deletes an automation and its actions. Deliveries stay as history; pending
// ones fail on their next attempt because their action is gone.
export const deleteAutomationWorkflow = createWorkflow(
  "delete-automation",
  function (input: { id: string }) {
    return new WorkflowResponse(deleteAutomationStep(input))
  }
)
