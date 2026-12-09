import { convertToLocale } from "@/lib/util/money"
import type { StoreQuote } from "@/types"
import type { AdminOrderPreview } from "@medusajs/types"
import { StatusBadge } from "@waylo-commerce/ui/components/badge"
import { cn } from "@waylo-commerce/ui/lib/utils"
import { ArrowRightIcon, ChevronDownIcon } from "lucide-react"
import { useState } from "react"
import { lineChange, lineOptions } from "./lines"

const TH = "py-2 pl-4 font-medium first:pl-0"
const TD = "py-3 pl-4 first:pl-0"
// Longer quotes show this many lines until expanded.
const COLLAPSED_LINES = 7

const CHANGE_BADGE = {
  added: { label: "New", color: "green" },
  removed: { label: "Removed", color: "red" },
  changed: { label: "Changed", color: "orange" },
} as const

/**
 * The quote's lines as the seller has priced them, next to the prices they were requested at,
 * then the current and new totals (Figma "Card/Items").
 */
const QuoteItems = ({
  quote,
  preview,
}: {
  quote: StoreQuote
  preview: AdminOrderPreview
}) => {
  const [expanded, setExpanded] = useState(false)
  const order = quote.draft_order
  const lines = preview.items ?? []
  const shown = expanded ? lines : lines.slice(0, COLLAPSED_LINES)
  const units = lines.reduce((sum, line) => sum + line.quantity, 0)
  const original = new Map((order.items ?? []).map((item) => [item.id, item]))
  // The seller hasn't priced it yet: quoted prices and the new total are still to come.
  const awaitingSeller = quote.status === "pending_merchant"
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: order.currency_code })

  return (
    <section className="flex flex-col gap-3 rounded-3xl bg-card px-5 pb-4 pt-5 text-card-foreground">
      <h2 className="flex items-baseline gap-2 text-lg font-semibold">
        Items
        <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
          {lines.length} {lines.length === 1 ? "line" : "lines"} · {units}{" "}
          {units === 1 ? "unit" : "units"}
        </span>
      </h2>

      <div className="-mx-1 overflow-x-auto px-1">
        <table className="w-full min-w-[44rem] text-ui">
          <thead>
            <tr className="border-b border-border text-left font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
              <th className={TH}>Product</th>
              <th className={cn(TH, "w-36")}>SKU</th>
              <th className={cn(TH, "w-14 text-right")}>Qty</th>
              <th className={cn(TH, "w-20 text-right")}>Unit</th>
              <th className={cn(TH, "w-24 text-right")}>Quoted unit</th>
              <th className={cn(TH, "w-24 text-right")}>Total</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((line) => {
              const before = original.get(line.id)
              const change = lineChange(line)
              const options = lineOptions(line)
              return (
                <tr
                  key={line.id}
                  className={cn(
                    "border-b border-border last:border-0",
                    change === "removed" && "text-muted-foreground"
                  )}
                  data-testid="quote-line"
                >
                  <td className={TD}>
                    <span className="flex items-center gap-3">
                      <span className="size-11 shrink-0 overflow-hidden rounded-xl bg-muted">
                        {line.thumbnail && (
                          <img
                            src={line.thumbnail}
                            alt=""
                            loading="lazy"
                            className="size-full object-cover"
                          />
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium">
                            {line.product_title ?? line.title}
                          </span>
                          {change && (
                            <StatusBadge color={CHANGE_BADGE[change].color}>
                              {CHANGE_BADGE[change].label}
                            </StatusBadge>
                          )}
                        </span>
                        {options && (
                          <span className="truncate text-xs text-muted-foreground">
                            {options}
                          </span>
                        )}
                      </span>
                    </span>
                  </td>
                  <td className={cn(TD, "font-mono text-muted-foreground")}>
                    {line.variant_sku ?? "—"}
                  </td>
                  <td className={cn(TD, "text-right font-mono font-medium")}>
                    {before && before.quantity !== line.quantity && (
                      <s className="mr-1.5 text-muted-foreground">
                        {before.quantity}
                      </s>
                    )}
                    {line.quantity}
                  </td>
                  <td className={cn(TD, "whitespace-nowrap text-right")}>
                    {before ? money(before.unit_price) : "—"}
                  </td>
                  <td className={cn(TD, "whitespace-nowrap text-right")}>
                    {awaitingSeller ? (
                      <span className="text-muted-foreground">Pending</span>
                    ) : (
                      money(line.unit_price)
                    )}
                  </td>
                  <td
                    className={cn(
                      TD,
                      "whitespace-nowrap text-right font-semibold"
                    )}
                  >
                    {money(line.total)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {lines.length > COLLAPSED_LINES && (
        <button
          type="button"
          onClick={() => setExpanded((open) => !open)}
          aria-expanded={expanded}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-border py-2.5 text-ui font-medium outline-none transition-colors hover:bg-muted focus-visible:shadow-focus"
        >
          {expanded ? "Show fewer lines" : `Show all ${lines.length} lines`}
          <ChevronDownIcon
            aria-hidden
            size={14}
            className={cn("transition-transform", expanded && "rotate-180")}
          />
        </button>
      )}

      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-muted px-4 py-4">
        <span className="flex flex-col gap-0.5">
          <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
            Current total
          </span>
          <span className="text-lg font-semibold">{money(order.total)}</span>
        </span>
        <ArrowRightIcon
          aria-hidden
          size={16}
          className="text-muted-foreground"
        />
        <span
          className={cn(
            "flex flex-col gap-0.5",
            awaitingSeller && "text-muted-foreground"
          )}
        >
          <span className="font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground">
            New total
          </span>
          <span className="text-lg font-semibold" data-testid="quote-new-total">
            {money(preview.total)}
          </span>
        </span>
        {awaitingSeller && (
          <span className="ml-auto text-ui text-muted-foreground">
            Updates when the seller responds
          </span>
        )}
      </div>
    </section>
  )
}

export default QuoteItems
