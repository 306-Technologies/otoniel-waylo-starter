import { cn } from "@waylo-commerce/ui/lib/utils"
import { convertToLocale } from "@/lib/util/money"
import { SearchIcon } from "@/modules/layout/components/icons"
import type { HttpTypes } from "@medusajs/types"
import { useMemo, useState } from "react"
import ProductGallery from "@/modules/cms/components/product-gallery"

import OrderFooter from "./order-footer"
import { useOrderLines } from "./use-order-lines"
import { realOptions } from "./shared"
import VariantRows from "./variant-rows"
import { amountOf, matches, valueOf, valuesOf, type Variant } from "./variants"
import VolumePricing from "./volume-pricing"

/** Above this many variants, a search box joins the option filter. */
const SEARCH_FROM = 10

const FOCUS = "outline-none focus-visible:shadow-focus"
const EASE = "ease-emphasized motion-reduce:transition-none"

/**
 * One product with a variant table: gallery, title, price, then steppers per variant, a running
 * total, add to cart and add to quote. The Quick order CMS block (Figma "Block 05") and the
 * product page's buy box for products with few variants (Figma "Block 14", Display = Table).
 * Volume prices, when the loader attached them, price each row by its quantity.
 *
 * Rows start with `initialVariantIds` (or the first `defaultRows`, or every variant). Buyers
 * reach the rest by filtering on the first option (when the product has two or more) or
 * searching, or with "Show all". Prices, stock and the variants themselves are the buyer's.
 */
export default function TableLayout({
  product,
  variants: variantsProp,
  region,
  initialVariantIds,
  defaultRows,
  titleAs: Title = "h1",
}: {
  product: HttpTypes.StoreProduct | null
  variants?: Variant[]
  region: HttpTypes.StoreRegion | null
  initialVariantIds?: string[]
  defaultRows?: number
  titleAs?: "h1" | "h2" | "h3"
}) {
  const variants = useMemo(
    () => variantsProp ?? product?.variants ?? [],
    [variantsProp, product]
  )
  const lines = useOrderLines({ product, variants, region })
  const [filter, setFilter] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [expanded, setExpanded] = useState(false)

  // The given variants in their order (skipping any Medusa no longer returns), else the first
  // `defaultRows`, else all.
  const initial = useMemo(() => {
    const first = defaultRows ? variants.slice(0, defaultRows) : variants
    if (!initialVariantIds?.length) return first
    const byId = new Map(variants.map((variant) => [variant.id, variant]))
    const picked = initialVariantIds
      .map((id) => byId.get(id))
      .filter((variant): variant is Variant => Boolean(variant))
    return picked.length ? picked : first
  }, [initialVariantIds, defaultRows, variants])

  // With two or more options, the first one with several values filters the rows (Colour in the
  // design); the rest name each row. With one option, it names the rows.
  const options = useMemo(
    () => (product ? realOptions(product) : []),
    [product]
  )
  const filterOption = useMemo(() => {
    if (options.length < 2) return null
    return (
      options.find(
        (option) =>
          new Set(variants.map((variant) => valueOf(variant, option.id))).size >
          1
      ) ?? null
    )
  }, [options, variants])
  const filterValues = useMemo(
    () => (filterOption ? valuesOf(variants, filterOption.id) : []),
    [filterOption, variants]
  )

  // Options that name a row: every option except the one the chips filter on.
  const rowOptions = options.filter((option) => option.id !== filterOption?.id)
  const rowLabel = (variant: Variant) => {
    const parts = rowOptions
      .map((option) => valueOf(variant, option.id))
      .filter(Boolean)
    return parts.length ? parts.join(" / ") : variant.title || variant.sku || ""
  }

  const term = query.trim().toLowerCase()
  const rows = useMemo(() => {
    const base = expanded || filter || term ? variants : initial
    return base.filter(
      (variant) =>
        !(
          filter &&
          filterOption &&
          valueOf(variant, filterOption.id) !== filter
        ) && matches(variant, term)
    )
  }, [expanded, filter, term, variants, initial, filterOption])

  if (!product || !variants.length) return null

  const currency =
    variants.find((variant) => variant.calculated_price)?.calculated_price
      ?.currency_code ?? region?.currency_code
  const money = (amount: number) =>
    currency ? convertToLocale({ amount, currency_code: currency }) : ""

  const amounts = variants
    .map(amountOf)
    .filter((amount): amount is number => amount !== null)
  const lowest = amounts.length ? Math.min(...amounts) : null
  const varies = amounts.some((amount) => amount !== lowest)

  const images = product.images?.length
    ? product.images
    : product.thumbnail
    ? [{ id: "thumbnail", url: product.thumbnail }]
    : []
  const hidden = variants.length - rows.length

  return (
    <div className="flex flex-col gap-8 rounded-xl bg-card p-5 text-card-foreground  xsmall:p-8 medium:flex-row medium:gap-10">
      {images.length > 0 && (
        <ProductGallery
          images={images}
          alt={product.title}
          className="shrink-0 medium:w-2/5"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col justify-start pt-10  gap-6">
        <div className="max-w-2xl flex flex-col gap-4">
          <Title className="heading-section" data-testid="product-title">
            {product.title}
          </Title>
          <p className="text-muted-foreground">{product?.description}</p>
        </div>
        {lowest !== null && (
          <p className="flex flex-wrap items-baseline gap-x-1">
            {varies && (
              <span className="text-sm text-muted-foreground">From</span>
            )}
            <span className="text-2xl font-semibold">{money(lowest)}</span>
            <span className="text-sm text-muted-foreground">/each</span>
          </p>
        )}

        {(filterOption || variants.length > SEARCH_FROM) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            {filterOption && (
              <div
                role="group"
                aria-label={filterOption.title}
                className="flex flex-wrap items-center gap-2"
              >
                <span className="text-sm text-muted-foreground">
                  {filterOption.title}
                </span>
                {[null, ...filterValues].map((value) => (
                  <button
                    key={value ?? "all"}
                    type="button"
                    onClick={() => setFilter(value)}
                    aria-pressed={filter === value}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm font-medium transition-colors duration-150",
                      EASE,
                      FOCUS,
                      filter === value
                        ? "border-foreground bg-foreground text-background"
                        : "border-border hover:border-foreground"
                    )}
                  >
                    {value ?? "All"}
                  </button>
                ))}
              </div>
            )}
            {variants.length > SEARCH_FROM && (
              <label className="ml-auto flex h-9 min-w-48 flex-1 items-center gap-2 rounded-lg bg-muted px-3 text-sm xsmall:max-w-64">
                <SearchIcon className="shrink-0 text-muted-foreground" />
                <span className="sr-only">Search variants</span>
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${variants.length} variants or SKUs`}
                  className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
                />
              </label>
            )}
          </div>
        )}

        <div className="quick-order-table overflow-hidden rounded-xl border border-border">
          <VariantRows
            rows={rows}
            labelTitle={
              rowOptions.length === 1 ? rowOptions[0].title : "Variant"
            }
            rowLabel={rowLabel}
            lines={lines}
            money={money}
            headClassName="bg-muted"
          />
          {!expanded && !filter && !term && hidden > 0 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className={`block w-full border-t border-border px-4 py-3 text-left text-sm font-semibold underline underline-offset-4 hover:no-underline ${FOCUS}`}
            >
              Show all {variants.length} variants
            </button>
          )}
        </div>

        <VolumePricing variants={variants} lines={lines} money={money} />

        <OrderFooter lines={lines} money={money} className="pt-5" />
      </div>
    </div>
  )
}
