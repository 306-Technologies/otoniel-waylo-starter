import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import {
  getAuthHeaders,
  getCartId,
  removeCartId,
} from "@/lib/data/server/cookies"
import {
  QuoteFilterParams,
  StoreCreateQuote,
  StoreCreateQuoteMessage,
  StoreQuotePreviewResponse,
  StoreQuoteResponse,
  StoreQuotesResponse,
} from "@/types"

// The quoted cart can't be checked out, so the buyer starts a new one.
export const createQuote = async (message?: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  const cartId = await getCartId()
  if (!cartId) {
    throw new Error("Your cart is empty.")
  }

  const body: StoreCreateQuote = message
    ? { cart_id: cartId, message }
    : { cart_id: cartId }

  const response = await sdk.client.fetch<StoreQuoteResponse>(`/store/quotes`, {
    method: "POST",
    body,
    headers,
  })

  await removeCartId()

  return response
}

export const fetchQuotes = async (query?: QuoteFilterParams) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client.fetch<StoreQuotesResponse>(
    `/store/quotes?order=-created_at`,
    {
      method: "GET",
      query,
      headers,
    }
  )
}

export const fetchQuote = async (id: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client.fetch<StoreQuoteResponse>(`/store/quotes/${id}`, {
    method: "GET",
    headers,
  })
}

export const fetchQuotePreview = async (id: string) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client.fetch<StoreQuotePreviewResponse>(
    `/store/quotes/${id}/preview`,
    {
      method: "GET",
      headers,
    }
  )
}

const postQuoteAction = async (
  id: string,
  action: "accept" | "reject" | "request-changes"
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<StoreQuoteResponse>(`/store/quotes/${id}/${action}`, {
      method: "POST",
      body: {},
      headers,
    })
}

export const acceptQuote = async (id: string) => postQuoteAction(id, "accept")

export const rejectQuote = async (id: string) => postQuoteAction(id, "reject")

export const requestQuoteChanges = async (id: string) =>
  postQuoteAction(id, "request-changes")

export const createQuoteMessage = async (
  id: string,
  body: StoreCreateQuoteMessage
) => {
  const headers = {
    ...(await getAuthHeaders()),
  }

  return sdk.client
    .fetch<StoreQuoteResponse>(`/store/quotes/${id}/messages`, {
      method: "POST",
      body,
      headers,
    })
}
