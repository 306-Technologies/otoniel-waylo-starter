import type { StoreApiComponents } from "@waylo-commerce/types"

export type PriceTier = StoreApiComponents["schemas"]["VariantPriceTier"]

// Variants carry their volume prices as `price_tiers` once the product loader
// attached them.
export type VariantWithPriceTiers = { id: string; price_tiers?: PriceTier[] }
