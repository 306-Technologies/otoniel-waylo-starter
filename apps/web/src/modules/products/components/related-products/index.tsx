import { HttpTypes } from "@medusajs/types"
import Product from "../product-preview"

type RelatedProductsProps = {
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
}

export default function RelatedProducts({
  products,
  region,
}: RelatedProductsProps) {
  if (!products.length) {
    return null
  }

  return (
    <div className="flex flex-col gap-y-6 small:py-12 py-6">
      <h2 className="heading-section">Other customers also viewed</h2>
      <ul className="grid grid-cols-1 xsmall:grid-cols-2 small:grid-cols-3 medium:grid-cols-4 gap-4">
        {products.map((product) => (
          <li key={product.id}>
            <Product region={region} product={product} />
          </li>
        ))}
      </ul>
    </div>
  )
}
