import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import type { PriceTier } from "@/types/price-tier"

/**
 * Sets `price_tiers` on each variant with volume prices for the buyer, so the buy box can show
 * them and price a line by its quantity. A failed lookup, or a catalog that hides prices, leaves
 * them unset; the cart prices every line itself.
 */
export const attachPriceTiers = async <T extends { id: string }>(
  productId: string,
  regionId: string,
  variants: T[]
): Promise<void> => {
  if (!variants.length) return
  const tiers = await sdk.client
    .fetch<{ price_tiers?: PriceTier[] }>(
      `/store/products/${encodeURIComponent(productId)}/price-tiers`,
      {
        method: "GET",
        headers: await getAuthHeaders(),
        query: { region_id: regionId },
      }
    )
    .then(({ price_tiers }) => price_tiers ?? [])
    .catch(() => [])
  const byVariant = new Map<string, PriceTier[]>()
  for (const tier of tiers) {
    byVariant.set(tier.variant_id, [
      ...(byVariant.get(tier.variant_id) ?? []),
      tier,
    ])
  }
  for (const variant of variants) {
    const own = byVariant.get(variant.id)
    if (own) Object.assign(variant, { price_tiers: own })
  }
}
