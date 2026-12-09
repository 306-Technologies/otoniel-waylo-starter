import { convertToLocale } from "@/lib/util/money"
import type { HttpTypes } from "@medusajs/types"

import { amountOf, type Variant } from "./variants"

export const FOCUS = "outline-none focus-visible:shadow-focus"
export const EASE = "ease-emphasized motion-reduce:transition-none"

/** Medusa's placeholder option on products without real options. */
export const realOptions = (product: HttpTypes.StoreProduct) =>
  (product.options ?? []).filter((option) => option.title !== "Default option")

/** Formats amounts in the variants' price currency, else the region's. */
export const moneyFor = (
  variants: Variant[],
  region: HttpTypes.StoreRegion
) => {
  const currency =
    variants.find((variant) => variant.calculated_price)?.calculated_price
      ?.currency_code ?? region.currency_code
  return (amount: number) =>
    convertToLocale({ amount, currency_code: currency })
}

/** The lowest price among the variants, and whether any differ from it. */
export const lowestPrice = (variants: Variant[]) => {
  const amounts = variants
    .map(amountOf)
    .filter((amount): amount is number => amount !== null)
  if (!amounts.length) return null
  const lowest = Math.min(...amounts)
  return { lowest, varies: amounts.some((amount) => amount !== lowest) }
}

export const imagesOf = (product: HttpTypes.StoreProduct) =>
  product.images?.length
    ? product.images
    : product.thumbnail
    ? [{ id: "thumbnail", url: product.thumbnail }]
    : []
