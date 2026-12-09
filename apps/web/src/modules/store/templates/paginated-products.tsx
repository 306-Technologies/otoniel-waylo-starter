import { Card } from "@waylo-commerce/ui/components/card"
import ProductPreview from "@/modules/products/components/product-preview"
import { Pagination } from "@/modules/store/components/pagination"
import { HttpTypes } from "@medusajs/types"
export type PaginatedProductsData = {
  products: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
  totalPages: number
}

export default function PaginatedProducts({
  page,
  data,
}: {
  page: number
  data: PaginatedProductsData | null
}) {
  if (!data) {
    return null
  }

  const { products, region, totalPages } = data

  return (
    <>
      <ul
        className="grid grid-cols-1 w-full small:grid-cols-3 medium:grid-cols-4 gap-3"
        data-testid="products-list"
      >
        {products.length > 0 ? (
          products.map((p) => {
            return (
              <li key={p.id}>
                <ProductPreview product={p} region={region} />
              </li>
            )
          })
        ) : (
          <Card className="text-center text-sm text-neutral-500">
            No products found for this category.
          </Card>
        )}
      </ul>
      {totalPages > 1 && (
        <Pagination
          data-testid="product-pagination"
          page={page}
          totalPages={totalPages}
        />
      )}
    </>
  )
}
