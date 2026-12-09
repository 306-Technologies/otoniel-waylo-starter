import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { assertCanShop, assertOwner, retrieveSavedCartAccess, type SavedCartRow } from "../../saved-carts/access"

export type AssertSavedCartAccessInput = { id: string; customer_id: string; need: "owner" | "shopper" }

export const assertSavedCartAccessStep = createStep(
  "assert-saved-cart-access",
  async (input: AssertSavedCartAccessInput, { container }) => {
    const access = await retrieveSavedCartAccess(container, input.id, input.customer_id)
    if (input.need === "owner") {
      assertOwner(access)
    } else {
      assertCanShop(access)
    }
    return new StepResponse<SavedCartRow>(access.saved_cart)
  }
)
