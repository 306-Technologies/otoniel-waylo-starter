import { cn } from "@waylo-commerce/ui/lib/utils"
import { useCatalogAccess } from "@/lib/context/catalog-access-context"
import { getProductPrice } from "@/lib/util/get-product-price"
import { productStock } from "@/lib/util/product-stock"
import LocalizedClientLink from "@/modules/common/components/localized-client-link"
import type { HttpTypes } from "@medusajs/types"
import OrderingUnavailable from "@/modules/products/components/ordering-unavailable"
import PreviewAddToCart from "./preview-add-to-cart"

const FOCUS = "outline-none focus-visible:shadow-focus"
/** At or below this, a tracked product shows its stock on the image. */
const LOW_STOCK = 10

/**
 * Product card (Figma "Block 06 · Product card"): image with an optional label, title, price
 * and, for a product with one variant, a quantity stepper and Add. A product with several
 * variants links to its page to choose one.
 *
 * `badge` is a label set by the editor (a CMS rail's "Bestseller"). Without one, the image
 * shows low or no stock when the stock is known.
 */
export default function ProductPreview({
  product,
  region,
  isFeatured,
  badge,
}: {
  product: HttpTypes.StoreProduct
  region: HttpTypes.StoreRegion
  /** Loads the image straight away (cards near the top of the page). */
  isFeatured?: boolean
  badge?: string | null
}) {
  const { showPrices, canOrder } = useCatalogAccess()
  const { cheapestPrice } = getProductPrice({ product })
  const variants = product.variants ?? []
  const href = `/products/${product.handle}`
  const image = product.thumbnail ?? product.images?.[0]?.url ?? null

  const stock = productStock(product)
  const label =
    badge ??
    (stock === null || stock > LOW_STOCK
      ? null
      : stock > 0
      ? `Low · ${stock} left`
      : "Out of stock")

  const amounts = new Set(
    variants
      .map((variant) => variant.calculated_price?.calculated_amount)
      .filter((amount): amount is number => typeof amount === "number")
  )

  return (
    <article
      data-testid="product-wrapper"
      className="group/card flex h-full flex-col gap-3.5 rounded-3xl bg-card p-3 text-card-foreground"
    >
      <LocalizedClientLink
        href={href}
        tabIndex={-1}
        aria-hidden
        draggable={false}
        className="relative block aspect-card select-none overflow-hidden rounded-xl bg-muted"
      >
        {image && (
          <img
            src={image}
            alt=""
            draggable={false}
            loading={isFeatured ? "eager" : "lazy"}
            decoding="async"
            className="size-full object-cover transition-transform duration-500 ease-emphasized group-hover/card:scale-105 motion-reduce:transition-none"
          />
        )}
        {label && (
          <span className="label-mono absolute left-3 top-3 rounded-md bg-foreground px-2 py-1 text-background">
            {label}
          </span>
        )}
      </LocalizedClientLink>

      <h3 className="text-base font-medium" data-testid="product-title">
        <LocalizedClientLink
          href={href}
          className={`rounded-sm hover:underline hover:underline-offset-4 ${FOCUS}`}
        >
          {product.title}
        </LocalizedClientLink>
      </h3>

      {!showPrices && <OrderingUnavailable className="mt-auto" />}

      {cheapestPrice && (
        <p className="mt-auto flex flex-wrap items-baseline gap-x-1">
          {amounts.size > 1 && (
            <span className="text-sm text-muted-foreground">From</span>
          )}
          {cheapestPrice.price_type === "sale" && (
            <span
              className="text-sm text-muted-foreground line-through"
              data-testid="original-price"
            >
              {cheapestPrice.original_price}
            </span>
          )}
          <span
            className={cn(
              "text-lg font-semibold",
              cheapestPrice.price_type === "sale" && "text-destructive"
            )}
            data-testid="price"
          >
            {cheapestPrice.calculated_price}
          </span>
          <span className="text-sm text-muted-foreground">/each</span>
        </p>
      )}

      {canOrder && variants.length === 1 ? (
        <PreviewAddToCart
          product={product}
          variant={variants[0]}
          region={region}
        />
      ) : (
        <LocalizedClientLink
          href={href}
          className={`flex h-9 items-center justify-center rounded-xl border border-border text-sm font-semibold transition-colors duration-150 ease-emphasized hover:bg-muted motion-reduce:transition-none ${FOCUS}`}
        >
          {canOrder ? "Choose options" : "View product"}
          <span className="sr-only"> for {product.title}</span>
        </LocalizedClientLink>
      )}
    </article>
  )
}

export function StockBadge({ quantity }: { quantity: number }) {
  return (
    <span
      className={cn(
        "absolute left-3 top-3 rounded-sm px-2 py-0.5 text-xs font-medium",
        {
          "bg-foreground text-background": quantity > 50,
          "bg-accent text-accent-foreground": quantity > 0 && quantity <= 50,
          "border border-border bg-card text-muted-foreground": quantity <= 0,
        }
      )}
    >
      {quantity > 50
        ? "In stock"
        : quantity > 0
        ? `Low stock · ${quantity} left`
        : "Out of stock"}
    </span>
  )
}
