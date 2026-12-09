import { useQuery } from "@tanstack/react-query"
import { invoiceSettingsApi } from "./api"
import { invoiceSettingsKeys } from "./query-keys"

export function useInvoiceSettings() {
  return useQuery({
    queryKey: invoiceSettingsKeys.all,
    queryFn: () => invoiceSettingsApi.retrieve(),
  })
}
