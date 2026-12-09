import { useQuery } from "@tanstack/react-query"
import { companyEmployeeKeys } from "../company-employees/query-keys"
import { companyWidgetsApi } from "./api"

// Keyed under the employee keys so employee changes refresh the widget.
export function useCustomerCompany(customerId: string) {
  return useQuery({
    queryKey: [...companyEmployeeKeys.all, "customer", customerId],
    queryFn: () => companyWidgetsApi.customerCompany(customerId),
  })
}

export function useEmployeeSpending(
  companyId: string,
  employeeId: string,
  currencyCode: string
) {
  return useQuery({
    queryKey: [...companyEmployeeKeys.all, "spending", employeeId, currencyCode],
    queryFn: () =>
      companyWidgetsApi.employeeSpending(companyId, employeeId, currencyCode),
  })
}

export function useOrderCompany(orderId: string) {
  return useQuery({
    queryKey: ["company-widgets", "order", orderId],
    queryFn: () => companyWidgetsApi.orderCompany(orderId),
  })
}

export function useOrderNetTerms(orderId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["company-widgets", "order-net-terms", orderId],
    queryFn: () => companyWidgetsApi.orderNetTerms(orderId),
    enabled,
    // Captures happen on this page, so read the settlement fresh.
    refetchOnMount: "always",
  })
}
