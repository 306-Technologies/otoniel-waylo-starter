import type { BigNumberInput, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import type { CartItemsChange } from "@waylo-commerce/company/cart-checks"
import { quantityRuleError } from "../errors"
import { loadEffectiveRules } from "./load-rules"
import { type CartLine, findViolation, quantitiesAfter, violationMessage } from "./quantities"

type CartItemsRow = {
  items?: ({ id: string; variant_id?: string | null; quantity: BigNumberInput } | null)[] | null
}

type VariantNameRow = { title?: string | null; product?: { title?: string | null } | null }

async function loadCartLines(container: MedusaContainer, cartId: string): Promise<CartLine[]> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "cart",
    fields: ["items.id", "items.variant_id", "items.quantity"],
    filters: { id: cartId },
  })
  const [cart]: (CartItemsRow | undefined)[] = data
  return (cart?.items ?? []).flatMap((item) =>
    item
      ? [
          {
            id: item.id,
            variant_id: item.variant_id ?? null,
            quantity: MathBN.convert(item.quantity).toNumber(),
          },
        ]
      : []
  )
}

async function variantName(container: MedusaContainer, variantId: string): Promise<string> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product_variant",
    fields: ["title", "product.title"],
    filters: { id: variantId },
  })
  const [variant]: (VariantNameRow | undefined)[] = data
  const product = variant?.product?.title
  const title = variant?.title
  if (product && title && title !== product) {
    return `${product} (${title})`
  }
  return product ?? title ?? "This item"
}

// Refuses a change that leaves a variant the change touches off its quantity
// rule. Runs inside Medusa's cart lock, so the lines read here are current.
export async function assertCartQuantityRules(
  container: MedusaContainer,
  { cart_id, change }: { cart_id: string | null; change: CartItemsChange }
): Promise<void> {
  const lines = cart_id ? await loadCartLines(container, cart_id) : []
  const quantities = quantitiesAfter(lines, change)
  if (!quantities.size) {
    return
  }

  // Each variant's own rule, else its product's. Variants are counted one by
  // one under a product rule too.
  const byVariant = await loadEffectiveRules(container, [...quantities.keys()])

  for (const [variantId, quantity] of quantities) {
    const rule = byVariant.get(variantId)?.rule
    const code = rule ? findViolation(rule, quantity) : null
    if (rule && code) {
      throw quantityRuleError(code, violationMessage(code, rule, await variantName(container, variantId), quantity))
    }
  }
}
