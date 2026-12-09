import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type UpsertQuantityRuleInput, upsertQuantityRuleStep } from "./steps/upsert-quantity-rule"
import { validateProductVariantStep } from "./steps/validate-product-variant"

// Sets a variant's minimum quantity and increment. Carts already holding the
// variant keep their lines; the rule applies to their next change and at
// checkout.
export const upsertQuantityRuleWorkflow = createWorkflow("upsert-quantity-rule", function (input: UpsertQuantityRuleInput) {
  const variantId = transform({ input }, ({ input }) => input.variant_id)
  validateProductVariantStep(variantId)
  const rule = upsertQuantityRuleStep(input)
  return new WorkflowResponse(rule)
})
