import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import {
  getLastFulfillmentStatus,
  getLastPaymentStatus,
} from "@medusajs/medusa/core-flows"
import type { StoreApiComponents } from "@waylo-commerce/types"
import companyOrderLink from "../../links/company-order"

export type CompanyOrderResponse = StoreApiComponents["schemas"]["CompanyOrder"]

export const companyOrderFields = [
  "id",
  "display_id",
  "status",
  "currency_code",
  "total",
  "metadata",
  "created_at",
  "customer.id",
  "customer.email",
  "customer.first_name",
  "customer.last_name",
  "items.id",
  "items.title",
  "items.thumbnail",
  "items.quantity",
  "items.product_id",
  "items.variant_id",
  "items.variant_sku",
]

// What Medusa's status helpers read to work out fulfillment and payment status.
const statusFields = [
  "payment_collections.status",
  "payment_collections.amount",
  "payment_collections.captured_amount",
  "payment_collections.refunded_amount",
  "fulfillments.packed_at",
  "fulfillments.shipped_at",
  "fulfillments.delivered_at",
  "fulfillments.canceled_at",
]

type CompanyOrderRow = {
  id: string
  display_id: number
  status: string
  fulfillment_status: string
  payment_status: string
  currency_code: string
  total: BigNumberValue
  metadata: Record<string, unknown> | null
  created_at: Date | string
  customer: {
    id: string
    email: string
    first_name: string | null
    last_name: string | null
  } | null
  items: {
    id: string
    title: string
    thumbnail: string | null
    quantity: BigNumberValue
    product_id: string | null
    variant_id: string | null
    variant_sku: string | null
  }[] | null
}

const toNumber = (value: BigNumberValue) => MathBN.convert(value).toNumber()

export function toCompanyOrder(row: CompanyOrderRow): CompanyOrderResponse {
  const items = (row.items ?? []).map((item) => ({
    id: item.id,
    title: item.title,
    thumbnail: item.thumbnail,
    quantity: toNumber(item.quantity),
    product_id: item.product_id,
    variant_id: item.variant_id,
    sku: item.variant_sku,
  }))
  const poNumber = row.metadata?.po_number

  return {
    id: row.id,
    display_id: row.display_id,
    status: row.status,
    fulfillment_status: row.fulfillment_status,
    payment_status: row.payment_status,
    currency_code: row.currency_code,
    total: toNumber(row.total),
    item_count: items.reduce((sum, item) => sum + item.quantity, 0),
    po_number: typeof poNumber === "string" && poNumber ? poNumber : null,
    placed_by: row.customer
      ? {
          id: row.customer.id,
          email: row.customer.email,
          first_name: row.customer.first_name,
          last_name: row.customer.last_name,
        }
      : null,
    items,
    created_at: new Date(row.created_at).toISOString(),
  }
}

// Orders reach a company through the company-order link, and query.graph can't
// filter orders by a linked module's fields. So read the company's order ids
// from the link table, then page through those orders. Statuses come from
// Medusa's own helpers, as on its order routes.
export async function listCompanyOrders(
  container: MedusaContainer,
  filters: {
    company_id: string
    customer_id?: string
    created_after?: string
  },
  pagination: { skip: number; take: number; order?: Record<string, string> }
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: links } = await query.graph({
    entity: companyOrderLink.entryPoint,
    fields: ["order_id"],
    filters: { company_id: filters.company_id },
  })
  const orderIds: string[] = links.map(
    (link: { order_id: string }) => link.order_id
  )
  if (!orderIds.length) {
    return { orders: [], count: 0 }
  }

  const { data, metadata } = await query.graph({
    entity: "order",
    fields: [...companyOrderFields, ...statusFields],
    filters: {
      id: orderIds,
      is_draft_order: false,
      ...(filters.customer_id ? { customer_id: filters.customer_id } : {}),
      ...(filters.created_after
        ? { created_at: { $gte: filters.created_after } }
        : {}),
    },
    pagination: {
      skip: pagination.skip,
      take: pagination.take,
      order: pagination.order ?? { created_at: "DESC" },
    },
  })
  const rows: CompanyOrderRow[] = data.map((order) => ({
    ...order,
    fulfillment_status: getLastFulfillmentStatus(order),
    payment_status: getLastPaymentStatus(order),
  }))

  return { orders: rows.map(toCompanyOrder), count: metadata?.count ?? rows.length }
}
