import { createWorkflow, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { type PlanSavedCartUpdateInput, planSavedCartUpdateStep } from "./steps/plan-saved-cart-update"
import { updateSavedCartStep } from "./steps/update-saved-cart"

// Renames a saved cart, or shares it with the owner's company or stops sharing it. Owner only.
export const updateSavedCartWorkflow = createWorkflow(
  "update-saved-cart",
  function (input: PlanSavedCartUpdateInput) {
    const update = planSavedCartUpdateStep(input)
    return new WorkflowResponse(updateSavedCartStep(update))
  }
)
