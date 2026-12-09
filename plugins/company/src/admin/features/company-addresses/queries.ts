import { useQuery } from "@tanstack/react-query"
import { companyAddressesApi } from "./api"
import { companyAddressKeys } from "./query-keys"

export function useCompanyAddresses(companyId: string) {
  return useQuery({
    queryKey: companyAddressKeys.list(companyId),
    queryFn: () => companyAddressesApi.list(companyId),
  })
}
