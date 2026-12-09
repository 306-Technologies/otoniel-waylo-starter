import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { FEATURES } from "@/lib/features"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import { StoreFreeShippingPrice } from "@/types/shipping-option/http"
import { HttpTypes } from "@medusajs/types"

export const listCartShippingMethods = async (cartId: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<HttpTypes.StoreShippingOptionListResponse>(
      `/store/shipping-options`,
      {
        method: "GET",
        query: { cart_id: cartId },
        headers,
      }
    )
    .then(({ shipping_options }) => shipping_options)
    .catch(() => {
      return null
    })
}

export const listCartFreeShippingPrices = async (
  cartId: string
): Promise<StoreFreeShippingPrice[]> => {
  if (!FEATURES.freeShipping) {
    return []
  }

  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{
      prices: StoreFreeShippingPrice[]
    }>(`/store/free-shipping/prices`, {
      method: "GET",
      query: { cart_id: cartId },
      headers,
    })
    .then((data) => data.prices)
}
