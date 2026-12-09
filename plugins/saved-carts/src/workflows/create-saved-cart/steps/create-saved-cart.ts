import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { savedCartService, type SavedCartRow } from "../../../saved-carts/access"
import type { NewSavedCart } from "./validate-saved-cart-source"

export const createSavedCartStep = createStep(
  "create-saved-cart",
  async (input: NewSavedCart, { container }) => {
    const created = await savedCartService(container).createSavedCarts({ ...input, shared: false })
    return new StepResponse<SavedCartRow, string>(created, created.id)
  },
  async (id, { container }) => {
    if (id) {
      await savedCartService(container).deleteSavedCarts(id)
    }
  }
)
