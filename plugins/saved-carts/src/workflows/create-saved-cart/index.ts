import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { createSavedCartStep } from "./steps/create-saved-cart"
import { type ValidateSavedCartSourceInput, validateSavedCartSourceStep } from "./steps/validate-saved-cart-source"

// Saves one of the buyer's open carts under a name, in the company they belong to, so it can be shared later.
export const createSavedCartWorkflow = createWorkflow(
  "create-saved-cart",
  function (input: ValidateSavedCartSourceInput) {
    const source = validateSavedCartSourceStep(input)
    return new WorkflowResponse(createSavedCartStep(source))
  }
)
