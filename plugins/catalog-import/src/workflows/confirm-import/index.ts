import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { startImportStep } from "./steps/start-import"

// Starts a previewed import. The run-imports job imports its products in the background.
export const confirmImportWorkflow = createWorkflow("confirm-import", function (id: string) {
  startImportStep(id)
  return new WorkflowResponse({ id })
})
