import { cn } from "@waylo-commerce/ui/lib/utils"
import { addToCartEventBus } from "@/lib/data/cart-event-bus"
import {
  fitQuantity,
  quantityRule,
  stepQuantity,
} from "@/lib/util/order-quantity"
import { orderLimit } from "@/lib/util/product-stock"
import { MinusIcon, PlusIcon } from "@/modules/layout/components/icons"
import type { HttpTypes } from "@medusajs/types"
import { useEffect, useState } from "react"

const FOCUS = "outline-none focus-visible:shadow-focus"
const STEP = `flex h-full w-8 items-center justify-center transition-colors duration-150 ease-emphasized hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none ${FOCUS}`

/**
 * Quantity stepper and Add for a product with one variant. Adds through the cart's optimistic
 * event bus, then reads "Added" for a moment. The cart checks stock again.
 */
export default function PreviewAddToCart({
  product,
  variant,
  region,
  initialQuantity = 1,
}: {
  product: HttpTypes.StoreProduct
  variant: HttpTypes.StoreProductVariant
  region: HttpTypes.StoreRegion
  /** The quantity to start on and return to after an add, e.g. the last one ordered. */
  initialQuantity?: number
}) {
  const max = orderLimit(variant)
  const rule = quantityRule(variant)
  // The variant's minimum, or 0 when its stock can't cover it.
  const smallest = fitQuantity(rule, 1, max)
  const start = fitQuantity(rule, initialQuantity, max) || smallest
  const soldOut = smallest === 0
  const [quantity, setQuantity] = useState(start)
  const [added, setAdded] = useState(false)

  useEffect(() => {
    if (!added) return
    const timer = setTimeout(() => setAdded(false), 1500)
    return () => clearTimeout(timer)
  }, [added])

  // While typing only the stock limit applies; the minimum and case size
  // are applied when the field is left or the item is added.
  const type = (next: number) =>
    setQuantity(Math.max(1, Math.min(max, Math.floor(next) || 1)))
  const fit = (next: number) => setQuantity(fitQuantity(rule, next, max) || smallest)

  const add = () => {
    if (soldOut) return
    addToCartEventBus.emitCartAdd({
      lineItems: [
        {
          productVariant: { ...variant, product },
          quantity: fitQuantity(rule, quantity, max) || smallest,
        },
      ],
      regionId: region.id,
    })
    setAdded(true)
    setQuantity(start)
  }


  return (
    <div className="flex items-center gap-2">
      <div className="flex h-9 shrink-0 items-center overflow-hidden rounded-xl border border-border">
        <button
          type="button"
          onClick={() => fit(stepQuantity(rule, quantity, -1, max))}
          disabled={soldOut || quantity <= smallest}
          aria-label={`Fewer ${product.title}`}
          className={STEP}
        >
          <MinusIcon size={14} />
        </button>
        <input
          inputMode="numeric"
          value={soldOut ? 0 : quantity}
          disabled={soldOut}
          onChange={(event) =>
            type(Number(event.target.value.replace(/\D/g, "")))
          }
          onBlur={() => fit(quantity)}
          onFocus={(event) => event.target.select()}
          aria-label={`Quantity of ${product.title}`}
          className="h-full w-10 bg-transparent text-center font-mono text-sm text-muted-foreground outline-none focus:text-foreground"
        />
        <button
          type="button"
          onClick={() => fit(stepQuantity(rule, quantity, 1, max))}
          disabled={
            soldOut || stepQuantity(rule, quantity, 1, max) === quantity
          }
          aria-label={`More ${product.title}`}
          className={STEP}
        >
          <PlusIcon size={14} />
        </button>
      </div>
      <button
        type="button"
        onClick={add}
        disabled={soldOut}
        aria-live="polite"
        className={cn(
          "flex h-9 min-w-0 flex-1 items-center justify-center rounded-xl px-3.5 text-sm font-semibold transition-colors duration-150 ease-emphasized disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground motion-reduce:transition-none",
          added
            ? "bg-foreground text-background"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
          FOCUS
        )}
      >
        {soldOut ? "Out of stock" : added ? "Added" : "Add"}
      </button>
    </div>
  )
}
