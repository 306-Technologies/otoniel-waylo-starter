import ProductRail from "@/modules/home/components/featured-products/product-rail"
import { HttpTypes } from "@medusajs/types"

export type FeaturedCollection = {
  collection: HttpTypes.StoreCollection
  products: HttpTypes.StoreProduct[] | null
}

export default function FeaturedProducts({
  collections,
  region,
}: {
  collections: FeaturedCollection[]
  region: HttpTypes.StoreRegion | null
}) {
  if (!region) {
    return null
  }

  return (
    <ul className="flex flex-col">
      {collections.map(({ collection, products }) => (
        <li key={collection.id}>
          <ProductRail
            collection={collection}
            productsWithPrices={products}
            region={region}
          />
        </li>
      ))}
    </ul>
  )
}
