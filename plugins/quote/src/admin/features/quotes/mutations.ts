import { useMutation, useQueryClient } from "@tanstack/react-query"
import { quoteEditApi, quotesApi } from "./api"
import { quoteKeys } from "./query-keys"
import type {
  AddQuoteItemsBody,
  CreateQuoteMessageBody,
  UpdateQuoteItemBody,
} from "./types"

function useInvalidateQuote(id: string) {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: quoteKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.detail(id) }),
      queryClient.invalidateQueries({ queryKey: [...quoteKeys.all, "preview"] }),
    ])
}

export function useSendQuote(id: string) {
  const invalidate = useInvalidateQuote(id)

  return useMutation({
    mutationFn: () => quotesApi.send(id),
    onSuccess: invalidate,
  })
}

export function useRejectQuote(id: string) {
  const invalidate = useInvalidateQuote(id)

  return useMutation({
    mutationFn: () => quotesApi.reject(id),
    onSuccess: invalidate,
  })
}

export function useCreateQuoteMessage(id: string) {
  const invalidate = useInvalidateQuote(id)

  return useMutation({
    mutationFn: (body: CreateQuoteMessageBody) =>
      quotesApi.createMessage(id, body),
    onSuccess: invalidate,
  })
}

// Line edits change the preview, and the quote's totals on the list and
// detail views.
function useInvalidatePreview(orderId: string) {
  const queryClient = useQueryClient()

  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: quoteKeys.preview(orderId) }),
      queryClient.invalidateQueries({ queryKey: quoteKeys.lists() }),
      queryClient.invalidateQueries({ queryKey: [...quoteKeys.all, "detail"] }),
    ])
}

export function useAddQuoteItems(orderId: string) {
  const invalidate = useInvalidatePreview(orderId)

  return useMutation({
    mutationFn: (body: AddQuoteItemsBody) =>
      quoteEditApi.addItems(orderId, body),
    onSuccess: invalidate,
  })
}

export function useUpdateQuoteItem(orderId: string) {
  const invalidate = useInvalidatePreview(orderId)

  return useMutation({
    mutationFn: ({
      itemId,
      actionId,
      body,
    }: {
      itemId: string
      actionId?: string
      body: UpdateQuoteItemBody
    }) =>
      actionId
        ? quoteEditApi.updateAddedItem(orderId, actionId, body)
        : quoteEditApi.updateOriginalItem(orderId, itemId, body),
    onSuccess: invalidate,
  })
}

export function useRemoveQuoteItemAction(orderId: string) {
  const invalidate = useInvalidatePreview(orderId)

  return useMutation({
    mutationFn: (actionId: string) =>
      quoteEditApi.removeAction(orderId, actionId),
    onSuccess: invalidate,
  })
}
