import type { ListQuotesQuery } from "./types"

export const quoteKeys = {
  all: ["quotes"] as const,
  lists: () => [...quoteKeys.all, "list"] as const,
  list: (query: ListQuotesQuery) => [...quoteKeys.lists(), query] as const,
  detail: (id: string) => [...quoteKeys.all, "detail", id] as const,
  preview: (orderId: string) => [...quoteKeys.all, "preview", orderId] as const,
}
