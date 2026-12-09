import { addToCartWorkflow } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { assertCustomerCartStep } from "../shared-steps/assert-customer-cart"
import { resolveReorderItemsStep } from "./steps/resolve-reorder-items"

export type ReorderInput = { order_id: string; cart_id: string; customer_id: string }

// Puts a past order's items back in the buyer's cart at today's prices. Lines whose variant is no longer sold are
// returned as skipped rather than failing the reorder.
export const reorderWorkflow = createWorkflow("reorder", function (input: ReorderInput) {
  const cart = assertCustomerCartStep(
    transform({ input }, ({ input }) => ({ cart_id: input.cart_id, customer_id: input.customer_id }))
  )
  const resolved = resolveReorderItemsStep(
    transform({ input, cart }, ({ input, cart }) => ({
      order_id: input.order_id,
      customer_id: input.customer_id,
      sales_channel_id: cart.sales_channel_id,
    }))
  )
  when("reorder-has-items", resolved, (resolved) => resolved.items.length > 0).then(() => {
    addToCartWorkflow.runAsStep({
      input: transform({ input, resolved }, ({ input, resolved }) => ({ cart_id: input.cart_id, items: resolved.items })),
    })
  })
  return new WorkflowResponse(
    transform({ input, resolved }, ({ input, resolved }) => ({
      cart_id: input.cart_id,
      added: resolved.items.length,
      skipped: resolved.skipped,
    }))
  )
})
