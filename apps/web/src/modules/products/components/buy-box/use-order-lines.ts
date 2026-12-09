import { toast } from "@waylo-commerce/ui/components/toaster"
import { addToCartBulk } from "@/lib/data/cart"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import {
  fitQuantity,
  quantityRule,
  stepQuantity,
} from "@/lib/util/order-quantity"
import { orderLimit } from "@/lib/util/product-stock"
import type { HttpTypes } from "@medusajs/types"
import { useNavigate, useParams } from "@tanstack/react-router"
import { useState } from "react"

import { type Variant, unitAmountOf } from "./variants"

/**
 * Quantities typed against many variants of one product, then added to the cart, or added and
 * taken to the cart to request a quote (the quote plugin quotes the whole cart).
 */
export const useOrderLines = ({
  product,
  variants,
  region,
}: {
  product: HttpTypes.StoreProduct | null
  variants: Variant[]
  region: HttpTypes.StoreRegion | null
}) => {
  const { countryCode } = useParams({ strict: false })
  const navigate = useNavigate()
  // A product with one variant starts at 1 (or its minimum), so the buyer can add it straight
  // away. With several, every row starts at 0: a 1 in each would add every variant to the cart.
  const initial = (): Record<string, number> => {
    const only = variants.length === 1 ? variants[0] : undefined
    if (!only) return {}
    return {
      [only.id]: fitQuantity(quantityRule(only), 1, orderLimit(only)),
    }
  }
  const [quantities, setQuantities] = useState(initial)
  const [busy, setBusy] = useState<"quote" | null>(null)

  const quantityOf = (variant: Variant) => quantities[variant.id] ?? 0
  const picked = variants.filter((variant) => quantityOf(variant) > 0)
  const units = picked.reduce((sum, variant) => sum + quantityOf(variant), 0)
  const total = picked.reduce(
    (sum, variant) =>
      sum +
      quantityOf(variant) * (unitAmountOf(variant, quantityOf(variant)) ?? 0),
    0
  )

  // `next` gets the current quantity, so quick repeated clicks all count.
  // While typing (`fit: false`) only the stock limit applies; the variant's
  // minimum and case size are applied when the field is left.
  const setQuantity = (
    variant: Variant,
    next: (current: number) => number,
    { fit = true }: { fit?: boolean } = {}
  ) =>
    setQuantities((prev) => {
      const value = next(prev[variant.id] ?? 0)
      const max = orderLimit(variant)
      const quantity = fit
        ? fitQuantity(quantityRule(variant), value, max)
        : Math.max(0, Math.min(max, Math.floor(value))) || 0
      return { ...prev, [variant.id]: quantity }
    })

  const step = (variant: Variant, direction: 1 | -1) =>
    setQuantity(variant, (current) =>
      stepQuantity(quantityRule(variant), current, direction, orderLimit(variant))
    )

  const clear = () => setQuantities(initial())

  const addToCart = () => {
    if (!region || !product || !units) return
    addToCartEventBus.emitCartAdd({
      lineItems: picked.map((variant) => ({
        productVariant: { ...variant, product },
        quantity: quantityOf(variant),
      })),
      regionId: region.id,
    })
    clear()
  }

  const addToQuote = async () => {
    if (!units || !countryCode) return
    setBusy("quote")
    try {
      await addToCartBulk({
        lineItems: picked.map((variant) => ({
          variant_id: variant.id,
          quantity: quantityOf(variant),
        })),
        countryCode,
      })
      clear()
      navigate({ href: `/${countryCode}/cart` })
    } catch {
      toast.error("Couldn't add these items. Try again.")
    } finally {
      setBusy(null)
    }
  }

  return {
    quantityOf,
    setQuantity,
    step,
    units,
    total,
    clear,
    addToCart,
    addToQuote,
    busy,
    canAddToCart: Boolean(region && product),
  }
}

export type OrderLines = ReturnType<typeof useOrderLines>
