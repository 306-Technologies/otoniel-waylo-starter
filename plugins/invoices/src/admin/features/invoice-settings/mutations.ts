import { useMutation, useQueryClient } from "@tanstack/react-query"
import { invoiceSettingsApi } from "./api"
import { invoiceSettingsKeys } from "./query-keys"
import type { InvoiceSettingsUpdate } from "./types"

export function useUpdateInvoiceSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: InvoiceSettingsUpdate) => invoiceSettingsApi.update(body),
    onSuccess: (response) => {
      queryClient.setQueryData(invoiceSettingsKeys.all, response)
      return queryClient.invalidateQueries({ queryKey: invoiceSettingsKeys.all })
    },
  })
}

export function useUploadInvoiceLogo() {
  return useMutation({
    mutationFn: (file: File) => invoiceSettingsApi.uploadLogo(file),
  })
}
