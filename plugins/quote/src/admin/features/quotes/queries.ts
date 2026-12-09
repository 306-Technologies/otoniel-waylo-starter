import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { sdk } from "../../lib/sdk"
import { quoteEditApi, quotesApi } from "./api"
import { quoteKeys } from "./query-keys"
import type { ListQuotesQuery } from "./types"

export function useQuotes(query: ListQuotesQuery) {
  return useQuery({
    queryKey: quoteKeys.list(query),
    queryFn: () => quotesApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useQuote(id: string) {
  return useQuery({
    queryKey: quoteKeys.detail(id),
    queryFn: () => quotesApi.retrieve(id),
  })
}

// The draft order with the open order edit applied.
export function useQuotePreview(orderId: string | undefined) {
  return useQuery({
    queryKey: quoteKeys.preview(orderId ?? ""),
    queryFn: () => quoteEditApi.preview(orderId ?? ""),
    enabled: Boolean(orderId),
  })
}

export function useVariantsForQuote(query: { limit: number; offset: number; q?: string }) {
  return useQuery({
    queryKey: ["quotes", "variants", query],
    queryFn: () =>
      sdk.admin.productVariant.list({
        ...query,
        fields: "id,title,sku,product.id,product.title,product.thumbnail",
      }),
    placeholderData: keepPreviousData,
  })
}
