import type { AdminApiOperations } from "@waylo-commerce/types"
import { sdk } from "../../lib/sdk"

type CustomerCompanyResponse =
  AdminApiOperations["adminGetCustomerCompany"]["responses"]["200"]["content"]["application/json"]

type EmployeeSpendingResponse =
  AdminApiOperations["adminGetCompanyEmployeeSpending"]["responses"]["200"]["content"]["application/json"]

type OrderNetTermsResponse =
  AdminApiOperations["adminGetOrderNetTerms"]["responses"]["200"]["content"]["application/json"]

type OrderCompanyResponse = {
  order: { id: string; company?: { id: string; name: string } | null }
}

export const companyWidgetsApi = {
  customerCompany: (customerId: string) =>
    sdk.client.fetch<CustomerCompanyResponse>(
      `/admin/customers/${customerId}/company`
    ),
  employeeSpending: (companyId: string, employeeId: string, currencyCode: string) =>
    sdk.client.fetch<EmployeeSpendingResponse>(
      `/admin/companies/${companyId}/employees/${employeeId}/spending`,
      { query: { currency_code: currencyCode } }
    ),
  orderNetTerms: (orderId: string) =>
    sdk.client.fetch<OrderNetTermsResponse>(`/admin/orders/${orderId}/net-terms`),
  // The company-order link resolves on Medusa's own order route.
  orderCompany: (orderId: string) =>
    sdk.client.fetch<OrderCompanyResponse>(`/admin/orders/${orderId}`, {
      query: { fields: "id,company.id,company.name" },
    }),
}
