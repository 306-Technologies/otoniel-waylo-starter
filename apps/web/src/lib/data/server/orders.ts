import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import { getAuthHeaders } from "@/lib/data/server/cookies"
import medusaError from "@/lib/util/medusa-error"
import type { StoreCompanyOrdersResponse } from "@/types"
import { B2BOrder } from "@/types/global"
import type { InvoicePdf, OrderInvoice } from "@/types/invoice"
import { HttpTypes } from "@medusajs/types"

export const retrieveOrder = async (id: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ order: B2BOrder }>(`/store/orders/${id}`, {
      method: "GET",
      query: {
        fields:
          "*payment_collections.payments,*items,+items.metadata,*items.variant,*items.product,*fulfillments",
      },
      headers,
    })
    .then(({ order }) => order)
    .catch((err) => medusaError(err))
}

// Null when the order has no invoice yet, or the backend has none to show this customer.
export const retrieveOrderInvoice = async (
  id: string
): Promise<OrderInvoice | null> => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<{ invoice: OrderInvoice | null }>(`/store/orders/${encodeURIComponent(id)}/invoice`, {
      method: "GET",
      headers,
    })
    .then(({ invoice }) => invoice)
    .catch(() => null)
}

// The auth token is an httpOnly cookie, so the PDF is fetched here and handed to the
// browser as base64.
export const downloadOrderInvoice = async (id: string): Promise<InvoicePdf> => {
  const headers = {
    ...(await getAuthHeaders()),
    accept: "application/pdf",
  }

  const response = await sdk.client.fetch<Response>(
    `/store/orders/${encodeURIComponent(id)}/invoice/pdf`,
    { method: "GET", headers }
  )
  const filename =
    /filename="([^"]+)"/.exec(
      response.headers.get("content-disposition") ?? ""
    )?.[1] ?? "invoice.pdf"

  return {
    filename,
    content_base64: Buffer.from(await response.arrayBuffer()).toString(
      "base64"
    ),
  }
}

export const listOrders = async (
  limit: number = 10,
  offset: number = 0,
  filters?: Record<string, any>
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<HttpTypes.StoreOrderListResponse>(`/store/orders`, {
      method: "GET",
      query: {
        limit,
        offset,
        order: "-created_at",
        fields: "*items,+items.metadata,*items.variant,*items.product",
        ...filters,
      },
      headers,
    })
    .then(({ orders }) => orders)
    .catch((err) => medusaError(err))
}

/** Every order in the buyer's company, for buyers with `view_company_orders`. */
export const listCompanyOrders = async (limit: number = 100) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<StoreCompanyOrdersResponse>(`/store/companies/me/orders`, {
      method: "GET",
      query: { limit },
      headers,
    })
    .catch((err) => medusaError(err))
}
