import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { cancelImportStep } from "./steps/cancel-import"

// Stops a running import; what it already imported stays in the catalog.
export const cancelImportWorkflow = createWorkflow("cancel-import", function (id: string) {
  cancelImportStep(id)
  return new WorkflowResponse({ id })
})
