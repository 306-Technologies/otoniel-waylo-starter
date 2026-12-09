import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import { listCollections } from "@/lib/data/server/collections"
import { attachPriceTiers } from "@/lib/data/server/price-tiers"
import { attachQuantityRules } from "@/lib/data/server/quantity-rules"
import { getRegion } from "@/lib/data/server/regions"
import { sortProducts } from "@/lib/util/sort-products"
import { SortOptions } from "@/modules/store/components/refinement-list/sort-products"
import { HttpTypes } from "@medusajs/types"

export const getProductsById = async ({
  ids,
  regionId,
}: {
  ids: string[]
  regionId: string
}) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
      credentials: "include",
      method: "GET",
      query: {
        id: ids,
        limit: ids.length,
        region_id: regionId,
        fields:
          "*variants,*variants.calculated_price,+variants.inventory_quantity",
      },
      headers,
    })
    .then(async ({ products }) => {
      await attachQuantityRules(products.flatMap((product) => product.variants ?? []))
      return products
    })
}

export const getProductByHandle = async (handle: string, regionId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[] }>(`/store/products`, {
      credentials: "include",
      method: "GET",
      query: {
        handle,
        region_id: regionId,
        fields:
          "*variants.calculated_price,+variants.inventory_quantity,+metadata,+tags,*categories",
      },
      headers,
    })
    .then(async ({ products }) => {
      const product = products[0]
      await Promise.all([
        attachQuantityRules(product?.variants ?? []),
        product &&
          attachPriceTiers(product.id, regionId, product.variants ?? []),
      ])
      return product
    })
}

export const listProducts = async ({
  pageParam = 1,
  queryParams,
  countryCode,
}: {
  pageParam?: number
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
  countryCode: string
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  const limit = queryParams?.limit || 12
  const _pageParam = Math.max(pageParam, 1)
  const offset = (_pageParam - 1) * limit
  const region = await getRegion(countryCode)

  if (!region) {
    return {
      response: { products: [], count: 0 },
      nextPage: null,
    }
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ products: HttpTypes.StoreProduct[]; count: number }>(
      `/store/products`,
      {
        credentials: "include",
        method: "GET",
        query: {
          limit,
          offset,
          region_id: region.id,
          fields:
            "*variants.calculated_price,*variants.options,+variants.inventory_quantity",
          ...queryParams,
        },
        headers,
      }
    )
    .then(async ({ products, count }) => {
      await attachQuantityRules(products.flatMap((product) => product.variants ?? []))
      const nextPage = count > offset + limit ? pageParam + 1 : null

      return {
        response: {
          products,
          count,
        },
        nextPage: nextPage,
        queryParams,
      }
    })
}

/**
 * This will fetch 100 products to the Next.js cache and sort them based on the sortBy parameter.
 * It will then return the paginated products based on the page and limit parameters.
 */
export const listProductsWithSort = async ({
  page = 0,
  queryParams,
  sortBy = "created_at",
  countryCode,
  optionValueIds,
}: {
  page?: number
  queryParams?: HttpTypes.FindParams &
    HttpTypes.StoreProductParams & { option_value_id?: string | string[] }
  sortBy?: SortOptions
  countryCode: string
  optionValueIds?: string[]
}): Promise<{
  response: { products: HttpTypes.StoreProduct[]; count: number }
  nextPage: number | null
  queryParams?: HttpTypes.FindParams & HttpTypes.StoreProductParams
}> => {
  const limit = queryParams?.limit || 12

  const dedupedOptionValueIds = optionValueIds?.length
    ? Array.from(new Set(optionValueIds))
    : undefined

  const {
    response: { products },
  } = await listProducts({
    pageParam: 0,
    queryParams: {
      ...queryParams,
      ...(dedupedOptionValueIds
        ? { option_value_id: dedupedOptionValueIds }
        : {}),
      limit: 100,
    },
    countryCode,
  })

  const sortedProducts = sortProducts(products, sortBy)

  // When filtering by option_value_id, the API's `count` may not reflect the
  // filtered set in client-side sort flows that pre-fetch a page of 100.
  // Recompute count from the actual returned list so pagination is correct.
  const effectiveCount = sortedProducts.length

  const pageParam = (page - 1) * limit

  const nextPage =
    effectiveCount > pageParam + limit ? pageParam + limit : null

  const paginatedProducts = sortedProducts.slice(pageParam, pageParam + limit)

  return {
    response: {
      products: paginatedProducts,
      count: effectiveCount,
    },
    nextPage,
    queryParams,
  }
}

export const listRelatedProducts = async (
  product: Pick<HttpTypes.StoreProduct, "id" | "collection_id" | "tags">,
  countryCode: string
) => {
  const region = await getRegion(countryCode)

  if (!region) {
    return []
  }

  // edit this function to define your related products logic
  const queryParams: HttpTypes.StoreProductParams & {
    tag_id?: string[]
    collection_id?: string[]
    is_giftcard?: boolean
  } = {}
  if (region?.id) {
    queryParams.region_id = region.id
  }
  if (product.collection_id) {
    queryParams.collection_id = [product.collection_id]
  }
  if (product.tags) {
    queryParams.tag_id = product.tags
      .map((t) => t.id)
      .filter(Boolean) as string[]
  }
  queryParams.is_giftcard = false

  return listProducts({
    queryParams,
    countryCode,
  }).then(({ response }) => {
    return response.products.filter(
      (responseProduct) => responseProduct.id !== product.id
    )
  })
}

export const listFeaturedProducts = async (countryCode: string) => {
  const { collections } = await listCollections({
    limit: "3",
    fields: "*products",
  })
  const region = await getRegion(countryCode)

  if (!collections || !region) {
    return { collections: [], region: null }
  }

  const featured = await Promise.all(
    collections.map(async (collection) => ({
      collection,
      products: collection.products
        ? await getProductsById({
            ids: collection.products.map((p) => p.id!),
            regionId: region.id,
          })
        : null,
    }))
  )

  return { collections: featured, region }
}

const PRODUCT_LIMIT = 12

export const listPaginatedProducts = async ({
  sortBy,
  page,
  collectionId,
  categoryId,
  productsIds,
  countryCode,
  optionValueIds,
}: {
  sortBy?: SortOptions
  page: number
  collectionId?: string
  categoryId?: string
  productsIds?: string[]
  countryCode: string
  optionValueIds?: string[]
}) => {
  const queryParams: {
    limit: number
    collection_id?: string[]
    category_id?: string[]
    id?: string[]
    order?: string
  } = {
    limit: PRODUCT_LIMIT,
  }

  if (collectionId) {
    queryParams["collection_id"] = [collectionId]
  } else if (categoryId) {
    queryParams["category_id"] = [categoryId]
  }

  if (productsIds) {
    queryParams["id"] = productsIds
  }

  if (sortBy === "created_at") {
    queryParams["order"] = "created_at"
  }

  const region = await getRegion(countryCode)

  if (!region) {
    return null
  }

  const {
    response: { products, count },
  } = await listProductsWithSort({
    page,
    queryParams,
    sortBy,
    countryCode,
    optionValueIds,
  })

  return {
    products,
    region,
    totalPages: Math.ceil(count / PRODUCT_LIMIT),
  }
}
