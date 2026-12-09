import { isDefined, MathBN } from "@medusajs/framework/utils"
import type { BigNumberInput } from "@medusajs/framework/types"
import {
  addToCartWorkflow,
  createCartWorkflow,
  updateLineItemInCartWorkflow,
} from "@medusajs/medusa/core-flows"
import { type CartItemsChange, getCartItemsChecks } from "../../cart-checks"

type ItemInput = { variant_id?: string | null; quantity: BigNumberInput }

const added = (items: ItemInput[] | undefined): CartItemsChange => ({
  action: "add",
  items: (items ?? []).map((item) => ({
    variant_id: item.variant_id,
    quantity: MathBN.convert(item.quantity).toNumber(),
  })),
})

// Medusa allows one handler per workflow hook, so these only run the checks
// other plugins register (the approval lock, quantity rules).
createCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  if (!input.items?.length) {
    return
  }
  for (const check of getCartItemsChecks()) {
    await check(container, { cart_id: null, change: added(input.items) })
  }
})

addToCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  for (const check of getCartItemsChecks()) {
    await check(container, { cart_id: input.cart_id, change: added(input.items) })
  }
})

updateLineItemInCartWorkflow.hooks.validate(async ({ input }, { container }) => {
  const { quantity } = input.update
  for (const check of getCartItemsChecks()) {
    await check(container, {
      cart_id: input.cart_id,
      change: {
        action: "update",
        item_id: input.item_id,
        quantity: isDefined(quantity)
          ? MathBN.convert(quantity).toNumber()
          : undefined,
      },
    })
  }
})
