import { useMutation, useQueryClient } from "@tanstack/react-query"
import { orderInvoiceApi } from "./api"
import { orderInvoiceKeys } from "./query-keys"
import type { Invoice } from "./types"

export function useGenerateOrderInvoice(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => orderInvoiceApi.generate(orderId),
    onSuccess: (response) => {
      queryClient.setQueryData(orderInvoiceKeys.detail(orderId), response)
      return queryClient.invalidateQueries({ queryKey: orderInvoiceKeys.detail(orderId) })
    },
  })
}

export function useDownloadOrderInvoice(orderId: string) {
  return useMutation({
    mutationFn: async (invoice: Invoice) => {
      const blob = await orderInvoiceApi.download(orderId)
      const url = URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.download = `${invoice.number}.pdf`
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    },
  })
}
