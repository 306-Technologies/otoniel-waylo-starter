import { HttpTypes } from "@medusajs/types"

import InteractiveLink from "@/modules/common/components/interactive-link"
import ProductPreview from "@/modules/products/components/product-preview"

export default function ProductRail({
  collection,
  productsWithPrices,
  region,
}: {
  collection: HttpTypes.StoreCollection
  productsWithPrices: HttpTypes.StoreProduct[] | null
  region: HttpTypes.StoreRegion
}) {
  if (!productsWithPrices) {
    return null
  }

  return (
    <div className="content-container py-12 small:py-16">
      <div className="flex items-end justify-between gap-4 mb-6 border-b border-border pb-3">
        <h2 className="font-display text-2xl small:text-3xl text-foreground">
          {collection.title}
        </h2>
        <InteractiveLink href={`/collections/${collection.handle}`}>
          View all
        </InteractiveLink>
      </div>
      <ul className="grid grid-cols-1 xsmall:grid-cols-2 small:grid-cols-4 gap-4">
        {productsWithPrices &&
          productsWithPrices.map((product) => (
            <li key={product.id}>
              <ProductPreview product={product} region={region} isFeatured />
            </li>
          ))}
      </ul>
    </div>
  )
}
