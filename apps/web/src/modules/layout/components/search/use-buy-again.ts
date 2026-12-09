import { listOrders } from "@/lib/data/orders"
import type { HttpTypes } from "@medusajs/types"
import { useEffect, useState } from "react"

const DAYS = 90
const MAX_LINES = 5
const ORDERS_TO_READ = 20

export type BuyAgainLine = {
  variantId: string
  productId: string
  handle: string | null
  title: string
  thumbnail: string | null
  quantity: number
  orderedAt: string
}

/** The latest line for each variant ordered in the last 90 days, newest first. */
export const buyAgainLines = (
  orders: HttpTypes.StoreOrder[],
  max = MAX_LINES
): BuyAgainLine[] => {
  const since = Date.now() - DAYS * 24 * 60 * 60 * 1000
  const lines = new Map<string, BuyAgainLine>()

  for (const order of orders) {
    if (new Date(order.created_at).getTime() < since) continue
    for (const item of order.items ?? []) {
      if (!item.variant_id || !item.product_id || lines.has(item.variant_id)) {
        continue
      }
      lines.set(item.variant_id, {
        variantId: item.variant_id,
        productId: item.product_id,
        handle: item.product_handle ?? null,
        title: item.product_title ?? item.title,
        thumbnail: item.thumbnail ?? null,
        quantity: item.quantity,
        orderedAt: String(order.created_at),
      })
    }
  }

  return [...lines.values()].slice(0, max)
}

/** Recently ordered items for the search panel. `null` while loading. */
export const useBuyAgain = (enabled: boolean) => {
  const [lines, setLines] = useState<BuyAgainLine[] | null>(null)

  useEffect(() => {
    if (!enabled) return
    let current = true
    listOrders(ORDERS_TO_READ)
      .then((orders) => current && setLines(buyAgainLines(orders ?? [])))
      .catch(() => current && setLines([]))
    return () => {
      current = false
    }
  }, [enabled])

  return enabled ? lines : []
}

/** "today", "yesterday" or "12 days ago". */
export const orderedAgo = (iso: string) => {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000)
  if (days <= 0) return "today"
  if (days === 1) return "yesterday"
  return `${days} days ago`
}
