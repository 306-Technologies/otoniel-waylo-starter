import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { savedCartNotFound, savedCartService, type SavedCartRow } from "../../../saved-carts/access"
import type { SavedCartUpdate } from "./plan-saved-cart-update"

type Previous = { id: string; name: string; shared: boolean; company_id: string | null }

export const updateSavedCartStep = createStep(
  "update-saved-cart",
  async (input: SavedCartUpdate, { container }) => {
    const service = savedCartService(container)
    const [previous] = await service.listSavedCarts({ id: input.id })
    if (!previous) {
      throw savedCartNotFound(input.id)
    }
    const updated = await service.updateSavedCarts(input)
    return new StepResponse<SavedCartRow, Previous>(updated, {
      id: previous.id,
      name: previous.name,
      shared: previous.shared,
      company_id: previous.company_id,
    })
  },
  async (previous, { container }) => {
    if (previous) {
      await savedCartService(container).updateSavedCarts(previous)
    }
  }
)
