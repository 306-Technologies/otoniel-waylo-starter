import { sdk } from "../../lib/sdk"
import type {
  AddQuoteItemsBody,
  CreateQuoteMessageBody,
  ListQuotesQuery,
  ListQuotesResponse,
  OrderEditPreviewResponse,
  QuoteResponse,
  UpdateQuoteItemBody,
} from "./types"

export const quotesApi = {
  list: (query: ListQuotesQuery) =>
    sdk.client.fetch<ListQuotesResponse>("/admin/quotes", { query }),
  retrieve: (id: string) =>
    sdk.client.fetch<QuoteResponse>(`/admin/quotes/${id}`),
  send: (id: string) =>
    sdk.client.fetch<QuoteResponse>(`/admin/quotes/${id}/send`, {
      method: "POST",
      body: {},
    }),
  reject: (id: string) =>
    sdk.client.fetch<QuoteResponse>(`/admin/quotes/${id}/reject`, {
      method: "POST",
      body: {},
    }),
  createMessage: (id: string, body: CreateQuoteMessageBody) =>
    sdk.client.fetch<QuoteResponse>(`/admin/quotes/${id}/messages`, {
      method: "POST",
      body,
    }),
}

// Line edits go through Medusa's native order edit routes on the quote's
// draft order. They're refused unless the quote is pending_merchant.
export const quoteEditApi = {
  preview: (orderId: string) => sdk.admin.order.retrievePreview(orderId),
  addItems: (orderId: string, body: AddQuoteItemsBody) =>
    sdk.admin.orderEdit.addItems(orderId, body),
  updateOriginalItem: (
    orderId: string,
    itemId: string,
    body: UpdateQuoteItemBody
  ) =>
    sdk.client.fetch<OrderEditPreviewResponse>(
      `/admin/order-edits/${orderId}/items/item/${itemId}`,
      { method: "POST", body }
    ),
  updateAddedItem: (
    orderId: string,
    actionId: string,
    body: UpdateQuoteItemBody
  ) =>
    sdk.client.fetch<OrderEditPreviewResponse>(
      `/admin/order-edits/${orderId}/items/${actionId}`,
      { method: "POST", body }
    ),
  removeAction: (orderId: string, actionId: string) =>
    sdk.admin.orderEdit.removeAddedItem(orderId, actionId),
}
