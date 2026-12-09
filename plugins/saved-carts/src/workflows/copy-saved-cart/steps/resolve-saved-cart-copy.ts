import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { retrieveCustomerCart } from "@waylo-commerce/quick-order/carts"
import { assertCanShop, retrieveSavedCartAccess, savedCartNotFound } from "../../../saved-carts/access"

export type ResolveSavedCartCopyInput = { id: string; customer_id: string; cart_id: string }

export type SavedCartCopy = { cart_id: string; items: { variant_id: string; quantity: number }[] }

type CartRow = {
  completed_at: Date | string | null
  items: { variant_id: string | null; quantity: number | string }[] | null
}

export const resolveSavedCartCopyStep = createStep(
  "resolve-saved-cart-copy",
  async (input: ResolveSavedCartCopyInput, { container }) => {
    const access = await retrieveSavedCartAccess(container, input.id, input.customer_id)
    assertCanShop(access)
    const target = await retrieveCustomerCart(container, input.cart_id, input.customer_id)
    if (target.id === access.saved_cart.cart_id) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "A saved cart can't be copied into itself")
    }
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: ["completed_at", "items.variant_id", "items.quantity"],
      filters: { id: access.saved_cart.cart_id },
    })
    const [cart]: CartRow[] = data
    if (!cart || cart.completed_at) {
      throw savedCartNotFound(input.id)
    }
    const items = (cart.items ?? []).flatMap((item) =>
      item.variant_id ? [{ variant_id: item.variant_id, quantity: Number(item.quantity) }] : []
    )
    return new StepResponse<SavedCartCopy>({ cart_id: target.id, items })
  }
)
