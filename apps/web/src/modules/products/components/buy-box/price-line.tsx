import type { Variant } from "./variants"
import { lowestPrice } from "./shared"

/** "€21.50 /each", or "from €6.40 /each" when variants are priced differently. */
export default function PriceLine({
  variants,
  money,
}: {
  variants: Variant[]
  money: (amount: number) => string
}) {
  const price = lowestPrice(variants)
  if (!price) return null
  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="text-2xl font-semibold">
        {price.varies && "from "}
        {money(price.lowest)}
      </span>
      <span className="text-sm text-muted-foreground">/each</span>
    </p>
  )
}
