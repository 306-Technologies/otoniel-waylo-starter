import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteQuantityRuleStep } from "./steps/delete-quantity-rule"

// Removes a variant's own rule. It follows its product's rule again, or
// takes any quantity when the product has none.
export const deleteQuantityRuleWorkflow = createWorkflow("delete-quantity-rule", function (variantId: string) {
  const deleted = deleteQuantityRuleStep(variantId)
  return new WorkflowResponse(deleted)
})
