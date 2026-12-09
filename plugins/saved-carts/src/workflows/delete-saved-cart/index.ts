import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { assertSavedCartAccessStep } from "../shared-steps/assert-saved-cart-access"
import { deleteSavedCartStep } from "./steps/delete-saved-cart"

export type DeleteSavedCartInput = { id: string; customer_id: string }

// Removes a saved cart from the owner's list. The Medusa cart itself is left alone; it may still be the current cart.
export const deleteSavedCartWorkflow = createWorkflow("delete-saved-cart", function (input: DeleteSavedCartInput) {
  assertSavedCartAccessStep(
    transform({ input }, ({ input }) => ({ id: input.id, customer_id: input.customer_id, need: "owner" as const }))
  )
  return new WorkflowResponse(deleteSavedCartStep(transform({ input }, ({ input }) => input.id)))
})
