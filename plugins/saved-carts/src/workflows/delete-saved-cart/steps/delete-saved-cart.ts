import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { savedCartService } from "../../../saved-carts/access"

export const deleteSavedCartStep = createStep(
  "delete-saved-cart",
  async (id: string, { container }) => {
    await savedCartService(container).softDeleteSavedCarts(id)
    return new StepResponse(id, id)
  },
  async (id, { container }) => {
    if (id) {
      await savedCartService(container).restoreSavedCarts(id)
    }
  }
)
