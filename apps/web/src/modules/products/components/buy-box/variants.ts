import { unitAmountAt } from "@/lib/util/price-tiers"
import type { VariantWithPriceTiers } from "@/types/price-tier"
import type { HttpTypes } from "@medusajs/types"

export type Variant = HttpTypes.StoreProductVariant

/** At or below this, stock reads as low. */
export const LOW_STOCK = 10

export type StockTone = "success" | "warning" | "muted"

export const amountOf = (variant: Variant): number | null =>
  typeof variant.calculated_price?.calculated_amount === "number"
    ? variant.calculated_price.calculated_amount
    : null

/** The unit price of a line of `quantity`, at the variant's volume price when one applies. */
export const unitAmountOf = (
  variant: Variant & VariantWithPriceTiers,
  quantity: number
): number | null =>
  unitAmountAt(amountOf(variant), variant.price_tiers, quantity)

export const valueOf = (variant: Variant, optionId: string): string | null =>
  variant.options?.find((option) => option.option_id === optionId)?.value ??
  null

/** In stock means it can be ordered now: untracked, counted above zero, or backorderable. */
export const isAvailable = (variant: Variant) =>
  !variant.manage_inventory ||
  (variant.inventory_quantity ?? 0) > 0 ||
  Boolean(variant.allow_backorder)

export const stockOf = (
  variant: Variant
): { label: string; tone: StockTone } => {
  if (!variant.manage_inventory) return { label: "In stock", tone: "success" }
  const quantity = variant.inventory_quantity ?? 0
  if (quantity > LOW_STOCK) {
    // Large counts say nothing useful to a buyer (and leak warehouse levels).
    const shown = quantity > 999 ? "999+" : String(quantity)
    return { label: `${shown} in stock`, tone: "success" }
  }
  if (quantity > 0) return { label: `Low · ${quantity} left`, tone: "warning" }
  if (variant.allow_backorder) return { label: "Backorder", tone: "warning" }
  return { label: "Out of stock", tone: "muted" }
}

export const TONE: Record<StockTone, { text: string; dot: string }> = {
  success: { text: "text-muted-foreground", dot: "bg-success" },
  warning: { text: "text-warning", dot: "bg-warning" },
  muted: { text: "text-muted-foreground", dot: "bg-muted-foreground/40" },
}

/** The distinct values of one option, in the order the variants list them. */
export const valuesOf = (variants: Variant[], optionId: string) => [
  ...new Set(
    variants
      .map((variant) => valueOf(variant, optionId))
      .filter((value): value is string => Boolean(value))
  ),
]

/** Searchable text for a variant: SKU, title and every option value. */
export const matches = (variant: Variant, term: string) =>
  !term ||
  [variant.sku, variant.title, ...(variant.options ?? []).map((o) => o.value)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(term)
