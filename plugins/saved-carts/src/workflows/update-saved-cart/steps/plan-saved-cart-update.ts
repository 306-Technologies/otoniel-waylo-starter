import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { assertCompanyPermission } from "@waylo-commerce/company/membership"
import { assertOwner, retrieveSavedCartAccess } from "../../../saved-carts/access"

export type PlanSavedCartUpdateInput = { id: string; customer_id: string; name?: string; shared?: boolean }

export type SavedCartUpdate = { id: string; name?: string; shared?: boolean; company_id?: string }

// Sharing needs the right to buy for the company, and shares into the company the owner is in now.
export const planSavedCartUpdateStep = createStep(
  "plan-saved-cart-update",
  async (input: PlanSavedCartUpdateInput, { container }) => {
    const access = await retrieveSavedCartAccess(container, input.id, input.customer_id)
    assertOwner(access)
    const update: SavedCartUpdate = { id: input.id }
    if (input.name !== undefined) {
      update.name = input.name
    }
    if (input.shared === true) {
      const membership = assertCompanyPermission(access.membership, { permission: "shop", requireActiveCompany: true })
      update.shared = true
      update.company_id = membership.company_id
    } else if (input.shared === false) {
      update.shared = false
    }
    return new StepResponse(update)
  }
)
