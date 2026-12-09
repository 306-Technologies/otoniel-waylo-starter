import { cn } from "@waylo-commerce/ui/lib/utils"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import {
  fitQuantity,
  quantityRuleHint,
  quantityRule,
  stepQuantity,
} from "@/lib/util/order-quantity"
import { orderLimit } from "@/lib/util/product-stock"
import { MinusIcon, PlusIcon } from "@/modules/layout/components/icons"

import type { OrderLines } from "./use-order-lines"
import { stockOf, TONE, type Variant, unitAmountOf } from "./variants"

const FOCUS = "outline-none focus-visible:shadow-focus"

/**
 * Variant rows with a quantity stepper each: label, SKU, stock, price, quantity and line total.
 * The columns collapse to a stacked row in narrow containers (`.quick-order-*` in globals.css).
 */
export default function VariantRows({
  rows,
  labelTitle,
  rowLabel,
  lines,
  money,
  headClassName,
}: {
  rows: Variant[]
  labelTitle: string
  rowLabel: (variant: Variant) => string
  lines: OrderLines
  money: (amount: number) => string
  headClassName?: string
}) {
  const { canOrder } = useCatalogAccess()
  return (
    <>
      <div
        aria-hidden
        className={cn(
          "quick-order-head label-mono border-b border-border px-4 py-2.5 text-muted-foreground",
          headClassName
        )}
      >
        <span>{labelTitle}</span>
        <span>SKU</span>
        <span>Stock</span>
        <span>Price</span>
        <span>Qty</span>
        <span className="text-right">Total</span>
      </div>
      {rows.length === 0 ? (
        <p className="px-4 py-6 text-sm text-muted-foreground">
          No variants match.
        </p>
      ) : (
        <ul>
          {rows.map((variant) => {
            const quantity = lines.quantityOf(variant)
            const max = orderLimit(variant)
            const amount = unitAmountOf(variant, quantity)
            const stock = stockOf(variant)
            const label = rowLabel(variant)
            const hint = quantityRuleHint(variant)
            const rule = quantityRule(variant)
            const orderable = fitQuantity(rule, 1, max) > 0
            return (
              <li
                key={variant.id}
                className="quick-order-row border-b border-border/60 px-4 py-2 last:border-b-0"
              >
                <span className="qo-label flex flex-col text-sm font-semibold">
                  {label}
                  {hint && (
                    <span className="text-xs font-normal text-muted-foreground">
                      {hint}
                    </span>
                  )}
                </span>
                <span className="qo-sku font-mono text-xs text-muted-foreground/80">
                  {variant.sku}
                </span>
                <span
                  className={cn(
                    "qo-stock flex items-center gap-2 text-sm",
                    TONE[stock.tone].text
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "size-1.5 rounded-full",
                      TONE[stock.tone].dot
                    )}
                  />
                  {stock.label}
                </span>
                <span className="qo-price font-mono text-sm text-muted-foreground">
                  {amount !== null ? money(amount) : "—"}
                </span>
                <span
                  className={cn(
                    "qo-qty flex h-9 items-center rounded-lg bg-muted",
                    !canOrder && "invisible"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => lines.step(variant, -1)}
                    disabled={quantity === 0}
                    aria-label={`Fewer ${label}`}
                    className={`flex h-full w-8 items-center justify-center rounded-l-lg disabled:opacity-40 ${FOCUS}`}
                  >
                    <MinusIcon size={14} />
                  </button>
                  <input
                    inputMode="numeric"
                    value={quantity}
                    disabled={!orderable}
                    onChange={(event) => {
                      // Read now: the updater runs later.
                      const typed =
                        Number(event.target.value.replace(/\D/g, "")) || 0
                      lines.setQuantity(variant, () => typed, { fit: false })
                    }}
                    onBlur={() => lines.setQuantity(variant, (current) => current)}
                    onFocus={(event) => event.target.select()}
                    aria-label={`Quantity of ${label}${
                      variant.sku ? ` (${variant.sku})` : ""
                    }`}
                    className={cn(
                      "h-full w-10 bg-transparent text-center font-mono text-sm font-medium outline-none",
                      quantity === 0 && "text-muted-foreground"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => lines.step(variant, 1)}
                    disabled={
                      !orderable ||
                      stepQuantity(rule, quantity, 1, max) === quantity
                    }
                    aria-label={`More ${label}`}
                    className={`flex h-full w-8 items-center justify-center rounded-r-lg disabled:opacity-40 ${FOCUS}`}
                  >
                    <PlusIcon size={14} />
                  </button>
                </span>
                <span
                  className={cn(
                    "qo-total text-right font-mono text-sm",
                    quantity && amount !== null
                      ? "font-semibold"
                      : "text-muted-foreground/60"
                  )}
                >
                  {quantity && amount !== null ? money(quantity * amount) : "—"}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
