import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { productAttributesApi } from "./api"
import { productAttributeKeys } from "./query-keys"
import type { ListProductAttributesQuery } from "./types"

// Enough for every attribute on the product widget and its form.
export const ALL_ATTRIBUTES_QUERY: ListProductAttributesQuery = { limit: 200, offset: 0 }

export function useProductAttributes(query: ListProductAttributesQuery) {
  return useQuery({
    queryKey: productAttributeKeys.list(query),
    queryFn: () => productAttributesApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useProductAttribute(id: string) {
  return useQuery({
    queryKey: productAttributeKeys.detail(id),
    queryFn: () => productAttributesApi.retrieve(id),
  })
}

export function useProductAttributeValues(productId: string) {
  return useQuery({
    queryKey: productAttributeKeys.productValues(productId),
    queryFn: () => productAttributesApi.productValues(productId),
  })
}
