import {
  addShippingMethodToCartWorkflow,
  refreshPaymentCollectionForCartWorkflow,
  updateCartPromotionsWorkflow,
  updateCartWorkflow,
} from "@medusajs/medusa/core-flows"
import { registerCartItemsCheck } from "@waylo-commerce/company/cart-checks"
import { assertCartUnlocked } from "../../approvals/cart-lock"

// ADR 0005: while a request is pending, no cart change goes through.
// Deleting a line item has no workflow hook; route middleware covers it.
// The company plugin owns the add-to-cart and line item update hooks, and
// checkout has its own approval check.
registerCartItemsCheck(async (container, { cart_id, change }) => {
  if (cart_id && change.action !== "complete") {
    await assertCartUnlocked(container, cart_id)
  }
})

updateCartWorkflow.hooks.validate(async ({ cart }, { container }) => {
  await assertCartUnlocked(container, cart.id)
})

updateCartPromotionsWorkflow.hooks.validate(async ({ cart }, { container }) => {
  await assertCartUnlocked(container, cart.id)
})

addShippingMethodToCartWorkflow.hooks.validate(
  async ({ cart }, { container }) => {
    await assertCartUnlocked(container, cart.id)
  }
)

refreshPaymentCollectionForCartWorkflow.hooks.validate(
  async ({ cart }, { container }) => {
    await assertCartUnlocked(container, cart.id)
  }
)
