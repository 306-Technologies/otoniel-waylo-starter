import type { AdminApiComponents } from "@waylo-commerce/types"

export type QuantityRule = AdminApiComponents["schemas"]["QuantityRule"]
export type ProductQuantityRule = AdminApiComponents["schemas"]["ProductQuantityRule"]
export type UpsertQuantityRule = AdminApiComponents["schemas"]["AdminUpsertQuantityRule"]
export type SoldBy = QuantityRule["sold_by"]

/** Whose rule a form or mutation edits: one variant's own, or the product's for all its variants. */
export type RuleTarget = { kind: "variant"; productId: string; variantId: string } | { kind: "product"; productId: string }
