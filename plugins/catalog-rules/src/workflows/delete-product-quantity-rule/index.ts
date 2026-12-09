import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { deleteProductQuantityRuleStep } from "./steps/delete-product-quantity-rule"

// Variants without a rule of their own can be ordered in any quantity again;
// variants with their own rule keep it.
export const deleteProductQuantityRuleWorkflow = createWorkflow(
  "delete-product-quantity-rule",
  function (productId: string) {
    const deleted = deleteProductQuantityRuleStep(productId)
    return new WorkflowResponse(deleted)
  }
)
