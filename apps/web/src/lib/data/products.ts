import * as products from "@/lib/data/server/products"
import { createServerFn } from "@tanstack/react-start"

const getProductsByIdFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: { ids: string[]; regionId: string }) => data)
  .handler(({ data }) => products.getProductsById(data))

const getProductByHandleFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: { handle: string; regionId: string }) => data)
  .handler(({ data }) =>
    products.getProductByHandle(data.handle, data.regionId)
  )

export const getProductsById = (data: { ids: string[]; regionId: string }) =>
  getProductsByIdFn({ data })

export const getProductByHandle = (handle: string, regionId: string) =>
  getProductByHandleFn({ data: { handle, regionId } })

type RelatedProductsInput = {
  product: Parameters<typeof products.listRelatedProducts>[0]
  countryCode: string
}
type PaginatedProductsInput = Parameters<
  typeof products.listPaginatedProducts
>[0]

const listRelatedProductsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: RelatedProductsInput) => data)
  .handler(({ data }) =>
    products.listRelatedProducts(data.product, data.countryCode)
  )

const listFeaturedProductsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((countryCode: string) => countryCode)
  .handler(({ data }) => products.listFeaturedProducts(data))

const listPaginatedProductsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: PaginatedProductsInput) => data)
  .handler(({ data }) => products.listPaginatedProducts(data))

export const listRelatedProducts = (data: RelatedProductsInput) =>
  listRelatedProductsFn({ data })

export const listFeaturedProducts = (countryCode: string) =>
  listFeaturedProductsFn({ data: countryCode })

export const listPaginatedProducts = (data: PaginatedProductsInput) =>
  listPaginatedProductsFn({ data })
