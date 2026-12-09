import type { AdminApiComponents } from "@waylo-commerce/types"

export type PriceTier = AdminApiComponents["schemas"]["PriceTier"]
export type SetPriceTiers = AdminApiComponents["schemas"]["AdminSetPriceTiers"]
export type PriceListOption = { id: string; title: string }

export type PriceTierGroup = {
  key: string
  price_list: PriceTier["price_list"]
  currency_code: string
  tiers: PriceTier[]
}

export const groupKey = (priceListId: string, currencyCode: string) => `${priceListId}:${currencyCode}`

export const groupPriceTiers = (tiers: PriceTier[]): PriceTierGroup[] => {
  const groups = new Map<string, PriceTierGroup>()
  for (const tier of tiers) {
    const key = groupKey(tier.price_list.id, tier.currency_code)
    const group = groups.get(key) ?? { key, price_list: tier.price_list, currency_code: tier.currency_code, tiers: [] }
    group.tiers.push(tier)
    groups.set(key, group)
  }
  return [...groups.values()]
}

export const describeRange = ({ min_quantity, max_quantity }: Pick<PriceTier, "min_quantity" | "max_quantity">) =>
  max_quantity === null ? `${min_quantity}+` : `${min_quantity} – ${max_quantity}`

export const formatAmount = (amount: number, currencyCode: string) =>
  new Intl.NumberFormat(undefined, { style: "currency", currency: currencyCode.toUpperCase() }).format(amount)
