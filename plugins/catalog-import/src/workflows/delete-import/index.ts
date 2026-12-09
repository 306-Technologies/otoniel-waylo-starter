import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteImportStep } from "./steps/delete-import"
import { purgeImportFileStep } from "./steps/purge-import-file"

// Discards an import that isn't running, with its product rows, and erases its file.
export const deleteImportWorkflow = createWorkflow("delete-import", function (id: string) {
  deleteImportStep(id)
  purgeImportFileStep(id)
  return new WorkflowResponse({ id })
})
