import { sdk } from "../../lib/sdk"
import type { Invoice } from "./types"

const path = (orderId: string) => `/admin/orders/${orderId}/invoice`

export const orderInvoiceApi = {
  retrieve: (orderId: string) => sdk.client.fetch<{ invoice: Invoice | null }>(path(orderId)),
  generate: (orderId: string) => sdk.client.fetch<{ invoice: Invoice }>(path(orderId), { method: "POST" }),
  download: async (orderId: string): Promise<Blob> => {
    const response = await sdk.client.fetch<Response>(`${path(orderId)}/pdf`, {
      headers: { accept: "application/pdf" },
    })
    return response.blob()
  },
}
