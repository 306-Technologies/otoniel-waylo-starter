import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { sdk } from "../../lib/sdk"
import { companiesApi } from "./api"
import { companyKeys } from "./query-keys"
import type { ListCompaniesQuery } from "./types"

export function useCompanies(query: ListCompaniesQuery) {
  return useQuery({
    queryKey: companyKeys.list(query),
    queryFn: () => companiesApi.list(query),
    placeholderData: keepPreviousData,
  })
}

export function useCompany(id: string) {
  return useQuery({
    queryKey: companyKeys.detail(id),
    queryFn: () => companiesApi.retrieve(id),
  })
}

// Currencies the store supports, for the company currency picker.
export function useStoreCurrencies() {
  return useQuery({
    queryKey: ["store", "currencies"],
    queryFn: async () => {
      const { stores } = await sdk.admin.store.list({
        fields: "supported_currencies.currency_code,supported_currencies.is_default",
      })
      return stores[0]?.supported_currencies ?? []
    },
  })
}
