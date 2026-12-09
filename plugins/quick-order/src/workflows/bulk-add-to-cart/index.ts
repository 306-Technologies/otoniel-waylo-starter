import { addToCartWorkflow } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { assertCustomerCartStep } from "../shared-steps/assert-customer-cart"

export type BulkAddToCartInput = {
  cart_id: string
  customer_id: string
  items: { variant_id: string; quantity: number }[]
}

// Adds many variants to the buyer's own cart through one native add to cart, so prices, stock, order rules and the
// approval lock apply exactly as for a single add, and a failure adds nothing.
export const bulkAddToCartWorkflow = createWorkflow("bulk-add-to-cart", function (input: BulkAddToCartInput) {
  assertCustomerCartStep(transform({ input }, ({ input }) => ({ cart_id: input.cart_id, customer_id: input.customer_id })))
  addToCartWorkflow.runAsStep({
    input: transform({ input }, ({ input }) => ({ cart_id: input.cart_id, items: input.items })),
  })
  return new WorkflowResponse(
    transform({ input }, ({ input }) => ({ cart_id: input.cart_id, added: input.items.length }))
  )
})
