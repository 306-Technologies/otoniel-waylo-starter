import { addToCartWorkflow } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { assertSavedCartAccessStep } from "../shared-steps/assert-saved-cart-access"

export type AddSavedCartItemsInput = {
  id: string
  customer_id: string
  items: { variant_id: string; quantity: number }[]
}

// Lets the owner, or a colleague who can buy for the company, add items to a saved cart over time. Goes through the
// native add to cart, so prices, stock, order rules and the approval lock apply.
export const addSavedCartItemsWorkflow = createWorkflow(
  "add-saved-cart-items",
  function (input: AddSavedCartItemsInput) {
    const savedCart = assertSavedCartAccessStep(
      transform({ input }, ({ input }) => ({ id: input.id, customer_id: input.customer_id, need: "shopper" as const }))
    )
    addToCartWorkflow.runAsStep({
      input: transform({ input, savedCart }, ({ input, savedCart }) => ({
        cart_id: savedCart.cart_id,
        items: input.items,
      })),
    })
    return new WorkflowResponse(savedCart)
  }
)
