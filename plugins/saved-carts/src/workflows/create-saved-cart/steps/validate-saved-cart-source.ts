import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { getCompanyMembership } from "@waylo-commerce/company/membership"
import { retrieveCustomerCart } from "@waylo-commerce/quick-order/carts"
import { savedCartService } from "../../../saved-carts/access"

export type ValidateSavedCartSourceInput = { cart_id: string; customer_id: string; name: string }

export type NewSavedCart = ValidateSavedCartSourceInput & { company_id: string | null }

export const validateSavedCartSourceStep = createStep(
  "validate-saved-cart-source",
  async (input: ValidateSavedCartSourceInput, { container }) => {
    const [cart, membership, [existing]] = await Promise.all([
      retrieveCustomerCart(container, input.cart_id, input.customer_id),
      getCompanyMembership(container, input.customer_id),
      savedCartService(container).listSavedCarts({ cart_id: input.cart_id }),
    ])
    if (existing) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `Cart with id ${cart.id} is already saved`)
    }
    return new StepResponse<NewSavedCart>({
      ...input,
      company_id: membership?.status === "active" ? membership.company_id : null,
    })
  }
)
