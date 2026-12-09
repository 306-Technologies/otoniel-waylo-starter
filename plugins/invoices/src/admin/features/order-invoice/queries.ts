import { useQuery } from "@tanstack/react-query"
import { orderInvoiceApi } from "./api"
import { orderInvoiceKeys } from "./query-keys"

export function useOrderInvoice(orderId: string) {
  return useQuery({
    queryKey: orderInvoiceKeys.detail(orderId),
    queryFn: () => orderInvoiceApi.retrieve(orderId),
  })
}
