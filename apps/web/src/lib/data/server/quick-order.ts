import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getOrSetCart } from "@/lib/data/server/cart"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import medusaError from "@/lib/util/medusa-error"
import type { QuickOrderLookup, QuickOrderRowInput, ReorderResult } from "@/types/quick-order"

async function currentCartId(countryCode: string): Promise<string> {
  const cart = await getOrSetCart(countryCode)
  if (!cart) {
    throw new Error("Error retrieving or creating cart")
  }
  return cart.id
}

export async function lookupQuickOrderSkus({
  items,
  countryCode,
}: {
  items: QuickOrderRowInput[]
  countryCode: string
}): Promise<QuickOrderLookup> {
  return sdk.client
    .fetch<QuickOrderLookup>("/store/quick-order/lookup", {
      method: "POST",
      headers: await getAuthHeaders(),
      body: { cart_id: await currentCartId(countryCode), items },
    })
    .catch(medusaError)
}

export async function lookupQuickOrderCsv({
  csv,
  countryCode,
}: {
  csv: string
  countryCode: string
}): Promise<QuickOrderLookup> {
  return sdk.client
    .fetch<QuickOrderLookup>("/store/quick-order/csv", {
      method: "POST",
      headers: await getAuthHeaders(),
      body: { cart_id: await currentCartId(countryCode), csv },
    })
    .catch(medusaError)
}

export async function reorder({
  orderId,
  countryCode,
}: {
  orderId: string
  countryCode: string
}): Promise<ReorderResult> {
  return sdk.client
    .fetch<ReorderResult>(`/store/orders/${encodeURIComponent(orderId)}/reorder`, {
      method: "POST",
      headers: await getAuthHeaders(),
      body: { cart_id: await currentCartId(countryCode) },
    })
    .catch(medusaError)
}
