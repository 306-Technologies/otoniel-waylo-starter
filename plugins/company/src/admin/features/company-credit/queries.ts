import { useQuery } from "@tanstack/react-query"
import { companyCreditApi } from "./api"
import { companyCreditKeys } from "./query-keys"

export function useCompanyCredit(companyId: string) {
  return useQuery({
    queryKey: companyCreditKeys.detail(companyId),
    queryFn: () => companyCreditApi.retrieve(companyId),
  })
}

export function useCompanyCreditBalance(companyId: string) {
  return useQuery({
    queryKey: companyCreditKeys.balance(companyId),
    queryFn: () => companyCreditApi.balance(companyId),
    // Captures happen on the order page, so never show a cached balance.
    refetchOnMount: "always",
  })
}
