import { STORE_NAME } from "@/lib/brand"
import {
  getProductByHandle,
  getProductsById,
  listRelatedProducts,
} from "@/lib/data/products"
import { listCategories } from "@/lib/data/categories"
import { listProductSpecifications } from "@/lib/data/product-attributes"
import { getRegion } from "@/lib/data/regions"
import ProductTemplate from "@/modules/products/templates"
import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/$countryCode/_main/products/$handle")({
  loader: async ({ params }) => {
    const region = await getRegion(params.countryCode)

    if (!region) {
      throw notFound()
    }

    const product = await getProductByHandle(params.handle, region.id)

    if (!product?.id) {
      throw notFound()
    }

    const [[pricedProduct], relatedProducts, categories, specifications] =
      await Promise.all([
      getProductsById({ ids: [product.id], regionId: region.id }),
      listRelatedProducts({
        product: {
          id: product.id,
          collection_id: product.collection_id,
          tags: product.tags,
        },
        countryCode: params.countryCode,
      }),
      listCategories(),
      listProductSpecifications(product.id),
    ])

    return {
      product,
      pricedProduct: pricedProduct ?? null,
      relatedProducts,
      region,
      categories,
      specifications,
    }
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return {}
    }

    const title = `${loaderData.product.title} | ${STORE_NAME}`
    const description = `${loaderData.product.title}`

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        ...(loaderData.product.thumbnail
          ? [{ property: "og:image", content: loaderData.product.thumbnail }]
          : []),
      ],
    }
  },
  component: ProductPage,
})

function ProductPage() {
  const {
    product,
    pricedProduct,
    relatedProducts,
    region,
    categories,
    specifications,
  } = Route.useLoaderData()

  return (
    <ProductTemplate
      product={product}
      pricedProduct={pricedProduct}
      relatedProducts={relatedProducts}
      region={region}
      categories={categories}
      specifications={specifications}
    />
  )
}
