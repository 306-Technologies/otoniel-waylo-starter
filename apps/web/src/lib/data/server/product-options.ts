import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import { HttpTypes } from "@medusajs/types"

export const listGlobalProductOptions = async (): Promise<
  HttpTypes.StoreProductOption[]
> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ product_options: HttpTypes.StoreProductOption[] }>(
      `/store/product-options`,
      {
        credentials: "include",
        method: "GET",
        query: {
          is_exclusive: false,
          fields: "*values",
          limit: 100,
        },
        headers,
      }
    )
    .then(({ product_options }) => product_options)
}
