import type { IPricingModuleService, MedusaContainer, PriceDTO } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import type { StoredTier } from "./tiers"

type PriceSetLink = { variant_id: string; price_set_id: string }

export type TierPrice = StoredTier & {
  currency_code: string
  price_list: { id: string; title: string; type: "sale" | "override"; status: "active" | "draft" }
}

export const pricingService = (container: MedusaContainer): IPricingModuleService =>
  container.resolve<IPricingModuleService>(Modules.PRICING)

export async function variantPriceSets(container: MedusaContainer, variantIds: string[]): Promise<Map<string, string>> {
  if (!variantIds.length) {
    return new Map()
  }
  const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
    entity: "product_variant_price_set",
    fields: ["variant_id", "price_set_id"],
    filters: { variant_id: variantIds },
  })
  const links: PriceSetLink[] = data
  return new Map(links.map((link) => [link.variant_id, link.price_set_id]))
}

const quantity = (value: PriceDTO["min_quantity"]): number | null => (value == null ? null : Number(value))

// A tier is a price list price with a quantity range and no other rules, such as a region.
export function toTierPrice(price: PriceDTO): TierPrice | null {
  const list = price.price_list
  const min = quantity(price.min_quantity)
  const max = quantity(price.max_quantity)
  if (
    !list?.title ||
    !list.type ||
    !list.status ||
    !price.currency_code ||
    price.amount == null ||
    price.price_rules?.length ||
    (min === null && max === null)
  ) {
    return null
  }
  return {
    id: price.id,
    currency_code: price.currency_code,
    min_quantity: min ?? 1,
    max_quantity: max,
    amount: Number(price.amount),
    price_list: { id: list.id, title: list.title, type: list.type, status: list.status },
  }
}

export async function listTierPrices(
  container: MedusaContainer,
  priceSetId: string,
  filters: { price_list_id?: string; currency_code?: string } = {}
): Promise<TierPrice[]> {
  const prices = await pricingService(container).listPrices(
    {
      price_set_id: [priceSetId],
      ...(filters.price_list_id ? { price_list_id: [filters.price_list_id] } : {}),
      ...(filters.currency_code ? { currency_code: filters.currency_code } : {}),
    },
    { relations: ["price_list", "price_rules"], take: null }
  )
  return prices.flatMap((price) => toTierPrice(price) ?? [])
}
