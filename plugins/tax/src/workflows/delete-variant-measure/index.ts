import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteVariantMeasureStep } from "./steps/delete-variant-measure"

export const deleteVariantMeasureWorkflow = createWorkflow("delete-variant-measure", function (variantId: string) {
  const deleted = deleteVariantMeasureStep(variantId)
  return new WorkflowResponse(deleted)
})
