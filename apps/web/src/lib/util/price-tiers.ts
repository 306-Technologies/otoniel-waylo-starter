import type { PriceTier, VariantWithPriceTiers } from "@/types/price-tier"

/** The tier a line of `quantity` units is priced at, or null when no tier covers it. */
export const tierFor = (
  tiers: PriceTier[] | undefined,
  quantity: number
): PriceTier | null =>
  (quantity > 0 &&
    tiers?.find(
      (tier) =>
        quantity >= tier.min_quantity &&
        (tier.max_quantity === null || quantity <= tier.max_quantity)
    )) ||
  null

/** The unit price at `quantity`: the tier's when one covers it, else `base`. */
export const unitAmountAt = (
  base: number | null,
  tiers: PriceTier[] | undefined,
  quantity: number
): number | null => tierFor(tiers, quantity)?.amount ?? base

/** "1–9", or "50+" for the last tier. */
export const tierRange = (tier: PriceTier): string =>
  tier.max_quantity === null
    ? `${tier.min_quantity}+`
    : tier.min_quantity === tier.max_quantity
    ? `${tier.min_quantity}`
    : `${tier.min_quantity}–${tier.max_quantity}`

const signature = (tiers: PriceTier[]) =>
  tiers
    .map((tier) => `${tier.min_quantity}:${tier.max_quantity}:${tier.amount}`)
    .join("|")

/** Variants with tiers, grouped so variants priced alike share one table. */
export const groupByTiers = <T extends VariantWithPriceTiers>(
  variants: T[]
): { tiers: PriceTier[]; variants: T[] }[] => {
  const groups = new Map<string, { tiers: PriceTier[]; variants: T[] }>()
  for (const variant of variants) {
    const tiers = variant.price_tiers ?? []
    if (tiers.length < 2) continue
    const key = signature(tiers)
    const group = groups.get(key) ?? { tiers, variants: [] }
    group.variants.push(variant)
    groups.set(key, group)
  }
  return [...groups.values()]
}
