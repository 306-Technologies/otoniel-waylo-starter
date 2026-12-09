import { cn } from "@waylo-commerce/ui/lib/utils"
import {
  fitQuantity,
  type QuantityRule,
  stepQuantity,
} from "@/lib/util/order-quantity"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import { MinusIcon, PlusIcon } from "@/modules/layout/components/icons"
import Thumbnail from "@/modules/products/components/thumbnail"
import type { Hit as HitType } from "instantsearch.js"
import { RotateCcwIcon } from "lucide-react"

/**
 * The index also holds per-currency prices, e.g. `min_price_eur`, but only for
 * sorting and facets. Displayed prices come from the live product.
 */
export type ProductHit = HitType<
  {
    title: string | null
    handle: string | null
    thumbnail: string | null
    skus?: string[]
  } & Record<string, unknown>
>

const FOCUS = "outline-none focus-visible:shadow-focus"
const STEP = `flex h-full w-8 items-center justify-center transition-colors duration-150 ease-emphasized hover:bg-muted disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none ${FOCUS}`

export type ResultRowProps = {
  id: string
  active: boolean
  href: string
  title: string
  thumbnail: string | null
  sku?: string | null
  variantTitle?: string | null
  /** "Last ordered 12 days ago · 24 units". */
  note?: string
  price: { amount: string; from: boolean } | null
  /** Set when one variant is known and in stock, so the row can add it. */
  order?: {
    quantity: number
    max: number
    /** The variant's minimum and step (its case size when sold by the case). */
    rule: QuantityRule
    added: boolean
    onQuantity: (quantity: number) => void
    onAdd: () => void
  }
  onOpen: () => void
  onHover: () => void
}

/**
 * One row of the search panel (Figma "Search · Workshop"): thumbnail, title, SKU and variant,
 * price, then a quantity stepper and Add. A product with several variants and no matched SKU, or one out of
 * stock, links to its page instead.
 */
export default function ResultRow({
  id,
  active,
  href,
  title,
  thumbnail,
  sku,
  variantTitle,
  note,
  price,
  order,
  onOpen,
  onHover,
}: ResultRowProps) {
  // While typing only the stock limit applies; the minimum and case size
  // are applied when the field is left.
  const type = (next: number) =>
    order?.onQuantity(Math.max(1, Math.min(order.max, Math.floor(next) || 1)))
  const fit = (next: number) =>
    order?.onQuantity(
      fitQuantity(order.rule, next, order.max) ||
        fitQuantity(order.rule, 1, order.max)
    )

  return (
    <li
      id={id}
      role="option"
      aria-selected={active}
      onMouseMove={onHover}
      className={cn(
        "flex items-center gap-3 rounded-2xl p-2.5 transition-colors duration-150",
        active && "bg-muted"
      )}
      data-testid="search-hit"
    >
      <LocalizedClientLink
        href={href}
        onClick={onOpen}
        tabIndex={-1}
        className="flex min-w-0 flex-1 items-center gap-3"
        data-testid="search-hit-link"
      >
        <span className="w-14 shrink-0">
          <Thumbnail thumbnail={thumbnail} size="square" type="preview" />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span
            className="truncate text-sm font-semibold text-foreground"
            data-testid="search-hit-title"
          >
            {title}
          </span>
          {(sku || variantTitle) && (
            <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
              {sku && <span className="font-mono">{sku}</span>}
              {variantTitle && <span className="truncate">{variantTitle}</span>}
            </span>
          )}
          {note && (
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <RotateCcwIcon aria-hidden size={12} className="shrink-0" />
              {note}
            </span>
          )}
        </span>
      </LocalizedClientLink>

      {price && (
        <span
          className="hidden shrink-0 text-right text-base font-semibold xsmall:block"
          data-testid="search-hit-price"
        >
          {price.from && (
            <span className="text-xs font-normal text-muted-foreground">
              from{" "}
            </span>
          )}
          {price.amount}
          <span className="text-xs font-normal text-muted-foreground">
            {" "}
            /each
          </span>
        </span>
      )}

      {order ? (
        <span className="flex shrink-0 items-center gap-2">
          <span className="hidden h-9 items-center overflow-hidden rounded-xl border border-border xsmall:flex">
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                fit(stepQuantity(order.rule, order.quantity, -1, order.max))
              }
              disabled={
                order.quantity <= fitQuantity(order.rule, 1, order.max)
              }
              aria-label={`Fewer ${title}`}
              className={STEP}
            >
              <MinusIcon size={14} />
            </button>
            <input
              inputMode="numeric"
              tabIndex={-1}
              value={order.quantity}
              onChange={(event) =>
                type(Number(event.target.value.replace(/\D/g, "")))
              }
              onBlur={() => fit(order.quantity)}
              onFocus={(event) => event.target.select()}
              aria-label={`Quantity of ${title}`}
              className="h-full w-11 bg-transparent text-center font-mono text-sm outline-none"
            />
            <button
              type="button"
              tabIndex={-1}
              onClick={() =>
                fit(stepQuantity(order.rule, order.quantity, 1, order.max))
              }
              disabled={
                stepQuantity(order.rule, order.quantity, 1, order.max) ===
                order.quantity
              }
              aria-label={`More ${title}`}
              className={STEP}
            >
              <PlusIcon size={14} />
            </button>
          </span>
          <button
            type="button"
            tabIndex={-1}
            onClick={order.onAdd}
            aria-live="polite"
            className={cn(
              "flex h-9 w-20 items-center justify-center rounded-xl text-sm font-semibold transition-colors duration-150 ease-emphasized motion-reduce:transition-none",
              order.added
                ? "bg-foreground text-background"
                : "bg-primary text-primary-foreground hover:bg-primary/90",
              FOCUS
            )}
            data-testid="search-hit-add"
          >
            {order.added ? "Added" : "Add"}
          </button>
        </span>
      ) : (
        <LocalizedClientLink
          href={href}
          onClick={onOpen}
          tabIndex={-1}
          className="flex h-9 shrink-0 items-center rounded-xl border border-border px-3.5 text-sm font-semibold hover:bg-muted"
        >
          View
        </LocalizedClientLink>
      )}
    </li>
  )
}
