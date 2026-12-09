import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { companyEmployeesApi } from "./api"
import { companyEmployeeKeys } from "./query-keys"

export function useCompanyEmployees(companyId: string, includeRemoved: boolean) {
  return useQuery({
    queryKey: companyEmployeeKeys.list(companyId, includeRemoved),
    queryFn: () => companyEmployeesApi.list(companyId, includeRemoved),
    placeholderData: keepPreviousData,
  })
}

export function useCustomerSearch(q: string) {
  return useQuery({
    queryKey: companyEmployeeKeys.customerSearch(q),
    queryFn: () => companyEmployeesApi.searchCustomers(q),
    enabled: q.trim().length >= 2,
    placeholderData: keepPreviousData,
  })
}
