import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type UpsertVariantMeasureInput, upsertVariantMeasureStep } from "./steps/upsert-variant-measure"
import { validateNetContentVariantStep } from "./steps/validate-net-content-variant"

export const upsertVariantMeasureWorkflow = createWorkflow(
  "upsert-variant-measure",
  function (input: UpsertVariantMeasureInput) {
    const variantId = transform({ input }, ({ input }) => input.variant_id)
    validateNetContentVariantStep(variantId)
    const measure = upsertVariantMeasureStep(input)
    return new WorkflowResponse(measure)
  }
)
