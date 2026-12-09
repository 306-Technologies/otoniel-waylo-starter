import type { CartItemsChange } from "@waylo-commerce/company/cart-checks"

export type QuantityRuleErrorCode = "quantity_below_minimum" | "quantity_not_in_increment"

export type QuantityRuleLimits = {
  sold_by: "unit" | "case"
  min_quantity: number
  increment: number
}

export type CartLine = { id: string; variant_id: string | null; quantity: number }

// A variant's quantity in the cart after the change, summed across its lines,
// for the variants the change touches (all of them at checkout). Removing a
// line touches nothing, so it is always allowed.
export function quantitiesAfter(lines: CartLine[], change: CartItemsChange): Map<string, number> {
  const totals = new Map<string, number>()
  const add = (variantId: string | null | undefined, quantity: number) => {
    if (variantId) {
      totals.set(variantId, (totals.get(variantId) ?? 0) + quantity)
    }
  }

  for (const line of lines) {
    const updated = change.action === "update" && line.id === change.item_id
    add(line.variant_id, updated ? change.quantity ?? line.quantity : line.quantity)
  }

  let touched: string[]
  if (change.action === "add") {
    change.items.forEach((item) => add(item.variant_id, item.quantity))
    touched = change.items.flatMap((item) => (item.variant_id ? [item.variant_id] : []))
  } else if (change.action === "update") {
    const line = lines.find((candidate) => candidate.id === change.item_id)
    touched = line?.variant_id && change.quantity ? [line.variant_id] : []
  } else {
    touched = [...totals.keys()]
  }

  return new Map(
    touched.flatMap((variantId) => {
      const quantity = totals.get(variantId) ?? 0
      return quantity > 0 ? [[variantId, quantity] as const] : []
    })
  )
}

export type QuantityRuleSource = "variant" | "product"

export type VariantProduct = { id: string; product_id: string | null }

// The rule each variant follows: its own, else its product's. Variants with
// neither are left out, so they take any quantity.
export function effectiveRules<R>(
  variants: VariantProduct[],
  variantRules: Map<string, R>,
  productRules: Map<string, R>
): Map<string, { rule: R; source: QuantityRuleSource }> {
  const result = new Map<string, { rule: R; source: QuantityRuleSource }>()
  for (const variant of variants) {
    const own = variantRules.get(variant.id)
    const inherited = variant.product_id ? productRules.get(variant.product_id) : undefined
    if (own) {
      result.set(variant.id, { rule: own, source: "variant" })
    } else if (inherited) {
      result.set(variant.id, { rule: inherited, source: "product" })
    }
  }
  return result
}

export function findViolation(rule: QuantityRuleLimits, quantity: number): QuantityRuleErrorCode | null {
  if (quantity < rule.min_quantity) {
    return "quantity_below_minimum"
  }
  if (quantity % rule.increment !== 0) {
    return "quantity_not_in_increment"
  }
  return null
}

const units = (count: number) => (count === 1 ? "1 unit" : `${count} units`)

export function violationMessage(
  code: QuantityRuleErrorCode,
  rule: QuantityRuleLimits,
  name: string,
  quantity: number
): string {
  const inCases = rule.sold_by === "case"
  const cases = rule.min_quantity / rule.increment
  const minimum = inCases
    ? `${units(rule.min_quantity)} (${cases === 1 ? "1 case" : `${cases} cases`} of ${rule.increment})`
    : units(rule.min_quantity)
  const reason =
    code === "quantity_below_minimum"
      ? `${name} has a minimum order of ${minimum}.`
      : inCases
        ? `${name} is sold in cases of ${rule.increment}, so order a multiple of ${rule.increment}.`
        : `${name} is sold in multiples of ${rule.increment}.`
  return `${reason} This cart would have ${units(quantity)}.`
}
