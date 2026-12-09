import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type UpsertProductQuantityRuleInput, upsertProductQuantityRuleStep } from "./steps/upsert-product-quantity-rule"
import { validateProductStep } from "./steps/validate-product"

// Sets the rule every variant of a product follows unless it has its own, so
// a product with many variants needs one rule plus the exceptions. Carts
// already holding a variant keep their lines; the rule applies to their next
// change and at checkout.
export const upsertProductQuantityRuleWorkflow = createWorkflow(
  "upsert-product-quantity-rule",
  function (input: UpsertProductQuantityRuleInput) {
    const productId = transform({ input }, ({ input }) => input.product_id)
    validateProductStep(productId)
    const rule = upsertProductQuantityRuleStep(input)
    return new WorkflowResponse(rule)
  }
)
