import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { BagIcon, QuoteIcon } from "@/modules/layout/components/icons"
import OrderingUnavailable from "@/modules/products/components/ordering-unavailable"
import { RotateCcwIcon } from "lucide-react"

import type { OrderLines } from "./use-order-lines"

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"
const BUTTON = `inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${EASE} ${FOCUS}`

/** Units and running total, then add to quote and add to cart. */
export default function OrderFooter({
  lines,
  money,
  showClear = false,
  className = "",
}: {
  lines: OrderLines
  money: (amount: number) => string
  /** "Clear all", for long lists where picked rows can be out of sight. */
  showClear?: boolean
  className?: string
}) {
  const { canOrder } = useCatalogAccess()
  const { units, total, busy } = lines
  if (!canOrder) return <OrderingUnavailable className={className} />

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 ${className}`}
    >
      <p aria-live="polite" className="text-lg font-semibold">
        {units} {units === 1 ? "unit" : "units"} · {money(total)}
      </p>
      <div className="flex flex-wrap items-center gap-2.5">
        {showClear && units > 0 && (
          <button
            type="button"
            onClick={lines.clear}
            className={`mr-2 inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-muted-foreground hover:text-foreground ${FOCUS}`}
          >
            <RotateCcwIcon aria-hidden size={14} />
            Clear all
          </button>
        )}
        <button
          type="button"
          onClick={lines.addToQuote}
          disabled={!units || busy !== null}
          className={`${BUTTON} border border-border bg-card hover:bg-muted`}
        >
          <QuoteIcon />
          {busy === "quote" ? "Adding…" : "Add to quote"}
        </button>
        <button
          type="button"
          onClick={lines.addToCart}
          disabled={!units || !lines.canAddToCart || busy !== null}
          className={`${BUTTON} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          <BagIcon />
          {units ? `Add ${units} to cart` : "Add to cart"}
        </button>
      </div>
    </div>
  )
}
