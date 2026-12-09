import { useLiveProducts } from "@/lib/hooks/use-live-products"
import { getPricesForVariant } from "@/lib/util/get-product-price"
import { orderLimit } from "@/lib/util/product-stock"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import {
  type BuyAgainLine,
  orderedAgo,
} from "@/modules/layout/components/search/use-buy-again"
import PreviewAddToCart from "@/modules/products/components/product-preview/preview-add-to-cart"
import Thumbnail from "@/modules/products/components/thumbnail"
import type { HttpTypes } from "@medusajs/types"
import { RotateCcwIcon } from "lucide-react"

import { OverviewCard } from "./card"

/**
 * Items ordered in the last 90 days, each with today's price and an add-to-cart that starts on
 * the quantity last ordered. Items no longer sold or out of stock link to their page.
 */
const BuyAgain = ({
  lines,
  region,
  canShop,
}: {
  lines: BuyAgainLine[]
  region: HttpTypes.StoreRegion
  /** Without the `shop` permission checkout is refused, so items link to their page. */
  canShop: boolean
}) => {
  const products = useLiveProducts(
    [...new Set(lines.map((line) => line.productId))],
    region.id
  )

  return (
    <OverviewCard
      title="Buy again"
      aside="From your last orders"
      link={{ href: "/account/orders", label: "Order history" }}
      testId="buy-again"
    >
      <ul className="flex flex-col">
        {lines.map((line) => {
          const product = products.get(line.productId)
          const variant = product?.variants?.find(
            ({ id }) => id === line.variantId
          )
          const price = variant ? getPricesForVariant(variant) : null
          const href = `/products/${product?.handle ?? line.handle}`
          return (
            <li
              key={line.variantId}
              className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b border-border py-3 first:pt-0 last:border-0 last:pb-0"
            >
              <LocalizedClientLink
                href={href}
                className="flex min-w-0 flex-1 basis-64 items-center gap-3 rounded-xl outline-none focus-visible:shadow-focus"
              >
                <span className="w-14 shrink-0">
                  <Thumbnail
                    thumbnail={line.thumbnail}
                    size="square"
                    type="preview"
                  />
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold">
                    {line.title}
                  </span>
                  {variant && (variant.sku || variant.title) && (
                    <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                      {variant.sku && (
                        <span className="font-mono">{variant.sku}</span>
                      )}
                      {variant.title && (
                        <span className="truncate">{variant.title}</span>
                      )}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <RotateCcwIcon aria-hidden size={12} className="shrink-0" />
                    Last ordered {orderedAgo(line.orderedAt)} · {line.quantity}{" "}
                    {line.quantity === 1 ? "unit" : "units"}
                  </span>
                </span>
              </LocalizedClientLink>

              <span className="ml-auto flex items-center gap-4">
                {price && (
                  <span className="whitespace-nowrap text-right text-base font-semibold">
                    {price.calculated_price}
                    <span className="text-xs font-normal text-muted-foreground">
                      {" "}
                      /each
                    </span>
                  </span>
                )}
                {canShop && product && variant && orderLimit(variant) > 0 ? (
                  <PreviewAddToCart
                    product={product}
                    variant={variant}
                    region={region}
                    initialQuantity={line.quantity}
                  />
                ) : (
                  product && (
                    <LocalizedClientLink
                      href={href}
                      className="flex h-9 items-center rounded-xl border border-border px-3.5 text-sm font-semibold outline-none hover:bg-muted focus-visible:shadow-focus"
                    >
                      View
                    </LocalizedClientLink>
                  )
                )}
              </span>
            </li>
          )
        })}
      </ul>
    </OverviewCard>
  )
}

export default BuyAgain
