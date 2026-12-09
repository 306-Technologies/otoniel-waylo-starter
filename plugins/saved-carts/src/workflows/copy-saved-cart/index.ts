import { addToCartWorkflow } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type ResolveSavedCartCopyInput, resolveSavedCartCopyStep } from "./steps/resolve-saved-cart-copy"

// Copies a saved cart's items into the caller's own cart. Colleagues check out a shared cart this way, so two buyers
// never pay for the same cart.
export const copySavedCartWorkflow = createWorkflow("copy-saved-cart", function (input: ResolveSavedCartCopyInput) {
  const copy = resolveSavedCartCopyStep(input)
  when("saved-cart-copy-has-items", copy, (copy) => copy.items.length > 0).then(() => {
    addToCartWorkflow.runAsStep({ input: copy })
  })
  return new WorkflowResponse(
    transform({ copy }, ({ copy }) => ({ cart_id: copy.cart_id, added: copy.items.length }))
  )
})
