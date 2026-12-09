import type { IPricingModuleService } from "@medusajs/framework/types"
import type { StoredPrice } from "./plan-prices"

export async function listStoredPrices(
  pricing: IPricingModuleService,
  priceSetId: string,
  currencies?: string[],
): Promise<StoredPrice[]> {
  const prices = await pricing.listPrices(
    { price_set_id: [priceSetId], ...(currencies ? { currency_code: currencies } : {}) },
    { relations: ["price_rules", "price_list"] },
  )
  return prices.map((price) => ({
    id: price.id,
    currency_code: price.currency_code ?? "",
    amount: Number(price.amount),
    price_list_id: price.price_list?.id ?? null,
    min_quantity: price.min_quantity == null ? null : Number(price.min_quantity),
    max_quantity: price.max_quantity == null ? null : Number(price.max_quantity),
    rules_count: price.price_rules?.length ?? 0,
  }))
}
