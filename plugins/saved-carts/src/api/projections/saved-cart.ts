import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { StoreApiComponents } from "@waylo-commerce/types"
import { savedCartNotFound, type SavedCartRow } from "../../saved-carts/access"

export type SavedCart = StoreApiComponents["schemas"]["SavedCart"]
export type SavedCartDetail = StoreApiComponents["schemas"]["SavedCartDetail"]
type SavedCartItem = StoreApiComponents["schemas"]["SavedCartItem"]

type CartItemRow = {
  id: string
  variant_id: string | null
  variant_sku: string | null
  title: string
  product_title: string | null
  variant_title: string | null
  thumbnail: string | null
  quantity: number | string
  unit_price: number | string
}
type CartRow = { id: string; currency_code: string; completed_at: Date | string | null; items: CartItemRow[] | null }
type CustomerRow = { id: string; first_name: string | null; last_name: string | null }

const summaryFields = ["id", "currency_code", "completed_at", "items.id", "items.quantity"]
const detailFields = [
  ...summaryFields,
  "items.variant_id",
  "items.variant_sku",
  "items.title",
  "items.product_title",
  "items.variant_title",
  "items.thumbnail",
  "items.unit_price",
]

const iso = (value: Date | string) => new Date(value).toISOString()

async function loadCarts(container: MedusaContainer, rows: SavedCartRow[], fields: string[]) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: carts }, { data: customers }] = await Promise.all([
    query.graph({ entity: "cart", fields, filters: { id: rows.map(({ cart_id }) => cart_id) } }),
    query.graph({
      entity: "customer",
      fields: ["id", "first_name", "last_name"],
      filters: { id: [...new Set(rows.map(({ customer_id }) => customer_id))] },
    }),
  ])
  const cartRows: CartRow[] = carts
  const customerRows: CustomerRow[] = customers
  return {
    carts: new Map(cartRows.map((cart) => [cart.id, cart])),
    customers: new Map(customerRows.map((customer) => [customer.id, customer])),
  }
}

function toSavedCart(row: SavedCartRow, cart: CartRow, owner: CustomerRow | undefined, customerId: string): SavedCart {
  const items = cart.items ?? []
  return {
    id: row.id,
    cart_id: row.cart_id,
    name: row.name,
    shared: row.shared,
    is_owner: row.customer_id === customerId,
    owner: {
      customer_id: row.customer_id,
      first_name: owner?.first_name ?? null,
      last_name: owner?.last_name ?? null,
    },
    company_id: row.company_id,
    currency_code: cart.currency_code,
    line_count: items.length,
    item_count: items.reduce((sum, item) => sum + Number(item.quantity), 0),
    created_at: iso(row.created_at),
    updated_at: iso(row.updated_at),
  }
}

const toItem = (item: CartItemRow): SavedCartItem => ({
  id: item.id,
  variant_id: item.variant_id,
  sku: item.variant_sku,
  title: item.product_title ?? item.title,
  variant_title: item.variant_title,
  thumbnail: item.thumbnail,
  quantity: Number(item.quantity),
  unit_price: Number(item.unit_price),
})

// Carts that were checked out drop out of the list.
export async function listSavedCartSummaries(
  container: MedusaContainer,
  rows: SavedCartRow[],
  customerId: string
): Promise<SavedCart[]> {
  if (!rows.length) {
    return []
  }
  const { carts, customers } = await loadCarts(container, rows, summaryFields)
  return rows.flatMap((row) => {
    const cart = carts.get(row.cart_id)
    return cart && !cart.completed_at ? [toSavedCart(row, cart, customers.get(row.customer_id), customerId)] : []
  })
}

export async function retrieveSavedCartSummary(
  container: MedusaContainer,
  row: SavedCartRow,
  customerId: string
): Promise<SavedCart> {
  const [summary] = await listSavedCartSummaries(container, [row], customerId)
  if (!summary) {
    throw savedCartNotFound(row.id)
  }
  return summary
}

export async function retrieveSavedCartDetail(
  container: MedusaContainer,
  row: SavedCartRow,
  customerId: string
): Promise<SavedCartDetail> {
  const { carts, customers } = await loadCarts(container, [row], detailFields)
  const cart = carts.get(row.cart_id)
  if (!cart || cart.completed_at) {
    throw savedCartNotFound(row.id)
  }
  return {
    ...toSavedCart(row, cart, customers.get(row.customer_id), customerId),
    items: (cart.items ?? []).map(toItem),
  }
}
