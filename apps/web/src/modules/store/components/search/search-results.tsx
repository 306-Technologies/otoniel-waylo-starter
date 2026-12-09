import { useLiveProducts } from "@/lib/hooks/use-live-products"
import useSearchSettled from "@/lib/hooks/use-search-settled"
import type { ProductHit } from "@/modules/layout/components/search/hit"
import ProductPreview from "@/modules/products/components/product-preview"
import SkeletonProductPreview from "@/modules/skeletons/components/skeleton-product-preview"
import SkeletonProductGrid from "@/modules/skeletons/templates/skeleton-product-grid"
import type { HttpTypes } from "@medusajs/types"
import { useState } from "react"
import { useInfiniteHits, useInstantSearch } from "react-instantsearch"

import SearchPagination, { createPageCache } from "./search-pagination"

const Message = ({
  tone = "muted",
  children,
}: {
  tone?: "muted" | "error"
  children: React.ReactNode
}) => (
  <div
    className={`rounded-3xl bg-card p-8 text-center text-sm ${
      tone === "error" ? "text-destructive" : "text-muted-foreground"
    }`}
  >
    {children}
  </div>
)

/**
 * The product grid: three Workshop product cards per row, priced live for the buyer, then the
 * pagination footer. A card shows a skeleton until its live product arrives.
 */
const SearchResults = ({ region }: { region: HttpTypes.StoreRegion }) => {
  const [cache] = useState(createPageCache)
  const { items, showMore, isLastPage } = useInfiniteHits<ProductHit>({
    cache,
  })
  const products = useLiveProducts(
    items.map((hit) => hit.objectID),
    region.id
  )
  const { status, error } = useInstantSearch()
  const { isSettled } = useSearchSettled()

  if (status === "error") {
    const errorStatus = (error as { status?: number } | undefined)?.status
    return (
      <Message tone="error">
        <p className="font-medium">
          Couldn&apos;t load products{errorStatus ? ` (${errorStatus})` : ""}
        </p>
        {error?.message && (
          <p className="mt-1 break-words text-xs">{error.message}</p>
        )}
      </Message>
    )
  }

  if (!items.length && !isSettled) {
    return <SkeletonProductGrid />
  }

  return (
    <>
      {items.length === 0 ? (
        <Message>No products match these filters.</Message>
      ) : (
        <ul
          className="grid w-full grid-cols-1 gap-4 xsmall:grid-cols-2 medium:grid-cols-3 large:grid-cols-4"
          data-testid="products-list"
        >
          {items.map((hit, index) => {
            const product = products.get(hit.objectID)
            return (
              <li key={hit.objectID}>
                {product ? (
                  <ProductPreview
                    product={product}
                    region={region}
                    isFeatured={index < 3}
                  />
                ) : (
                  <SkeletonProductPreview />
                )}
              </li>
            )
          })}
        </ul>
      )}

      <SearchPagination
        shown={items.length}
        isLastPage={isLastPage}
        onLoadMore={showMore}
        onClearPages={cache.clear}
      />
    </>
  )
}

export default SearchResults
