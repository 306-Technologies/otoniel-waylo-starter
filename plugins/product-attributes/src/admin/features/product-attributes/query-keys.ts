import type { ListProductAttributesQuery } from "./types"

export const productAttributeKeys = {
  all: ["product-attributes"] as const,
  lists: () => [...productAttributeKeys.all, "list"] as const,
  list: (query: ListProductAttributesQuery) => [...productAttributeKeys.lists(), query] as const,
  detail: (id: string) => [...productAttributeKeys.all, "detail", id] as const,
  productValues: (productId: string) => [...productAttributeKeys.all, "product-values", productId] as const,
}
