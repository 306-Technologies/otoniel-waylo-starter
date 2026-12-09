import { cn } from "@waylo-commerce/ui/lib/utils"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { groupByTiers, tierFor, tierRange } from "@/lib/util/price-tiers"
import type { PriceTier, VariantWithPriceTiers } from "@/types/price-tier"
import { useId } from "react"

import type { OrderLines } from "./use-order-lines"
import type { Variant } from "./variants"

/** Above this many variants, a table's caption counts them instead of naming them. */
const NAMED_VARIANTS = 3

const nameOf = (variant: Variant) => variant.title || variant.sku || ""

/**
 * "Volume pricing": quantity ranges and their unit price, one table per set of variants priced
 * alike. The range a picked quantity falls in is highlighted. The cart applies the same prices.
 */
export default function VolumePricing({
  variants,
  lines,
  money,
}: {
  variants: (Variant & VariantWithPriceTiers)[]
  lines: OrderLines
  money: (amount: number) => string
}) {
  const { showPrices } = useCatalogAccess()
  const headingId = useId()
  const groups = groupByTiers(variants)
  if (!showPrices || !groups.length) return null
  const named = groups.length > 1 || groups[0].variants.length < variants.length

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="label-mono text-muted-foreground">
        Volume pricing
      </h2>
      <div className="flex flex-wrap gap-4">
        {groups.map((group) => {
          const active = new Set(
            group.variants
              .map((variant) => tierFor(group.tiers, lines.quantityOf(variant)))
              .filter((tier): tier is PriceTier => tier !== null)
          )
          return (
            <table
              key={group.variants[0].id}
              className="min-w-56 border-separate border-spacing-0 overflow-hidden rounded-xl border border-border text-sm"
            >
              {named && (
                <caption className="px-1 pb-1.5 text-left text-xs text-muted-foreground">
                  {group.variants.length > NAMED_VARIANTS
                    ? `${group.variants.length} variants`
                    : group.variants.map(nameOf).join(", ")}
                </caption>
              )}
              <thead className="bg-muted label-mono text-muted-foreground">
                <tr>
                  <th scope="col" className="px-3 py-2 text-left font-medium">
                    Qty
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Unit price
                  </th>
                </tr>
              </thead>
              <tbody>
                {group.tiers.map((tier) => {
                  const on = active.has(tier)
                  return (
                    <tr
                      key={tier.min_quantity}
                      aria-current={on ? "true" : undefined}
                      className={cn(on && "bg-muted font-semibold")}
                    >
                      <td className="border-t border-border/60 px-3 py-2 font-mono">
                        {tierRange(tier)}
                      </td>
                      <td className="border-t border-border/60 px-3 py-2 text-right font-mono">
                        {money(tier.amount)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )
        })}
      </div>
    </section>
  )
}
