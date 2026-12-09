import type { CompanyOrder } from "@/types"
import type { HttpTypes } from "@medusajs/types"

type Buyer = {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
}

/**
 * A buyer's own order in the shape the company orders route returns, so the account order
 * tables read one shape whichever route the orders came from.
 */
export const toOrderRow = (
  order: HttpTypes.StoreOrder,
  buyer: Buyer
): CompanyOrder => {
  const items = (order.items ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    thumbnail: item.thumbnail ?? null,
    quantity: item.quantity,
    product_id: item.product_id ?? null,
    variant_id: item.variant_id ?? null,
    sku: item.variant_sku ?? null,
  }))
  const poNumber = order.metadata?.po_number

  return {
    id: order.id,
    display_id: order.display_id ?? 0,
    status: order.status,
    fulfillment_status: order.fulfillment_status,
    payment_status: order.payment_status,
    currency_code: order.currency_code,
    total: order.total,
    item_count: items.reduce((sum, item) => sum + item.quantity, 0),
    po_number: typeof poNumber === "string" && poNumber ? poNumber : null,
    placed_by: {
      id: buyer.id,
      email: buyer.email,
      first_name: buyer.first_name,
      last_name: buyer.last_name,
    },
    items,
    created_at: new Date(order.created_at ?? Date.now()).toISOString(),
  }
}

/** "Jordan Lee", else the email, else "Former employee" once the account is gone. */
export const placedByName = (placedBy: CompanyOrder["placed_by"]) =>
  placedBy
    ? [placedBy.first_name, placedBy.last_name].filter(Boolean).join(" ") ||
      placedBy.email
    : "Former employee"
