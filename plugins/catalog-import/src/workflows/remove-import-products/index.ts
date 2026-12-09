import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { removeImportProductsStep } from "./steps/remove-import-products"

// Takes products out of a previewed import, so the run leaves them alone. A mapping change previews the file
// again and brings them back.
export const removeImportProductsWorkflow = createWorkflow(
  "remove-import-products",
  function (input: { id: string; product_ids: string[] }) {
    const removed = removeImportProductsStep(input)
    return new WorkflowResponse(removed)
  },
)
