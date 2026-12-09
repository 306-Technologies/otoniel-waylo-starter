import type { ListImportProductsQuery, ListImportsQuery } from "./types"

export const importKeys = {
  all: ["imports"] as const,
  lists: () => [...importKeys.all, "list"] as const,
  list: (query: ListImportsQuery) => [...importKeys.lists(), query] as const,
  detail: (id: string) => [...importKeys.all, "detail", id] as const,
  products: (id: string) => [...importKeys.detail(id), "products"] as const,
  productList: (id: string, query: ListImportProductsQuery) =>
    [...importKeys.products(id), query] as const,
  product: (id: string, productId: string) => [...importKeys.products(id), "detail", productId] as const,
  formats: () => [...importKeys.all, "formats"] as const,
}
