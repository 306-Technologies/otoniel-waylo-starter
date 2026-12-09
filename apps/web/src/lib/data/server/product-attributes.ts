import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import type {
  FilterableAttribute,
  ProductSpecification,
} from "@/types/product-attribute"

// Specifications and filters are extras: a failed lookup renders the page
// without them rather than failing it.
export const listProductSpecifications = async (
  productId: string
): Promise<ProductSpecification[]> =>
  sdk.client
    .fetch<{ product_attribute_values: ProductSpecification[] }>(
      `/store/products/${encodeURIComponent(productId)}/attribute-values`,
      { method: "GET", headers: await getAuthHeaders() }
    )
    .then(({ product_attribute_values }) => product_attribute_values)
    .catch(() => [])

export const listFilterableAttributes = async (): Promise<
  FilterableAttribute[]
> =>
  sdk.client
    .fetch<{ product_attributes: FilterableAttribute[] }>(
      "/store/product-attributes",
      { method: "GET", headers: await getAuthHeaders(), query: { limit: 200 } }
    )
    .then(({ product_attributes }) => product_attributes)
    .catch(() => [])
