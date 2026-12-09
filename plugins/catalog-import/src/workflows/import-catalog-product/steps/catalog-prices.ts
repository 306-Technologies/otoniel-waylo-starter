import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { z } from "@medusajs/framework/zod"

const PriceSets = z.array(z.object({ variant_id: z.string(), price_set_id: z.string() }))
const Prices = z.array(
  z.object({
    id: z.string(),
    price_set_id: z.string(),
    amount: z.coerce.number(),
    price_list_id: z.string().nullable().optional(),
    min_quantity: z.coerce.number().nullable().optional(),
    max_quantity: z.coerce.number().nullable().optional(),
    price_rules: z.array(z.object({ id: z.string() })).nullable().optional(),
  }),
)

export type BasePrice = { id: string; price_set_id: string; amount: number }

// The base price of a currency: no price list, no rules (regions) and no quantity tier. Only these are changed.
export async function basePrices(container: MedusaContainer, priceSetIds: string[], currencyCode: string): Promise<BasePrice[]> {
  if (!priceSetIds.length) {
    return []
  }
  const prices = await container
    .resolve(Modules.PRICING)
    .listPrices({ price_set_id: priceSetIds, currency_code: currencyCode }, { relations: ["price_rules"] })
  return Prices.parse(prices)
    .filter(
      ({ price_list_id, price_rules, min_quantity, max_quantity }) =>
        !price_list_id && !price_rules?.length && min_quantity == null && max_quantity == null,
    )
    .map(({ id, price_set_id, amount }) => ({ id, price_set_id, amount }))
}

export async function priceSetsOf(container: MedusaContainer, variantIds: string[]): Promise<Map<string, string>> {
  if (!variantIds.length) {
    return new Map()
  }
  const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "product_variant_price_set",
    fields: ["variant_id", "price_set_id"],
    filters: { variant_id: variantIds },
  })
  return new Map(PriceSets.parse(data).map((link) => [link.variant_id, link.price_set_id]))
}
