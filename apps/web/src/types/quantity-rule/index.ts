import type { StoreApiComponents } from "@waylo-commerce/types"

export type QuantityRule = StoreApiComponents["schemas"]["QuantityRule"]

// Variants carry their rule as `quantity_rule` once the product or cart loader
// attached it.
export type VariantWithQuantityRule = { id: string; quantity_rule?: QuantityRule | null }
