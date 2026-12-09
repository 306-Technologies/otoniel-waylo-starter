import { HttpTypes } from "@medusajs/types"
import CategoryBreadcrumb from "@/modules/categories/category-breadcrumb"
import BuyBox from "@/modules/products/components/buy-box"
import Specifications from "@/modules/products/components/specifications"
import RelatedProducts from "@/modules/products/components/related-products"
import StoreBreadcrumb from "@/modules/store/components/store-breadcrumb"
import type { ProductSpecification } from "@/types/product-attribute"
import React from "react"
import AiSlot from "@/modules/ai-slots/ai-slot"

type ProductTemplateProps = {
  product: HttpTypes.StoreProduct
  pricedProduct: HttpTypes.StoreProduct | null
  relatedProducts: HttpTypes.StoreProduct[]
  region: HttpTypes.StoreRegion
  /** Every category, to walk the product's category up to the top for the breadcrumb. */
  categories: HttpTypes.StoreProductCategory[]
  /** The product's visible attribute values. */
  specifications: ProductSpecification[]
}

const ProductTemplate: React.FC<ProductTemplateProps> = ({
  product,
  pricedProduct,
  relatedProducts,
  region,
  categories,
  specifications,
}) => {
  // The breadcrumb follows the product's first category, as the shop pages do.
  const category = categories.find(
    (candidate) => candidate.id === product.categories?.[0]?.id
  )

  return (
    <div className="flex flex-col gap-y-4 pb-4 small:pb-8">
      <div
        className="content-container flex flex-col gap-4"
        data-testid="product-container"
      >
        {category ? (
          <CategoryBreadcrumb
            categories={categories}
            category={category}
            current={product.title}
          />
        ) : (
          <StoreBreadcrumb current={product.title} />
        )}
        <BuyBox
          product={product}
          pricedProduct={pricedProduct}
          region={region}
        />
        <Specifications specifications={specifications} />
      </div>
      <div
        className="content-container"
        data-testid="related-products-container"
      >
        <div className="flex flex-col gap-4">
          <AiSlot slot={{ placement: "product", product_id: product.id }} />
          <RelatedProducts products={relatedProducts} region={region} />
        </div>
      </div>
    </div>
  )
}

export default ProductTemplate
