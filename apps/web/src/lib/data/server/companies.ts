import "@tanstack/react-start/server-only"

import { sdk } from "@/lib/config"
import {
  getAuthHeaders,
} from "@/lib/data/server/cookies"
import {
  CompanyMembership,
  EmployeeSpending,
  ModuleCompany,
  QueryEmployee,
  StoreCompanyCreditResponse,
  StoreCompanyResponse,
  StoreCreateCompany,
  StoreEmployeeResponse,
  StoreEmployeesResponse,
  StoreMembershipResponse,
  StoreMyCompanyResponse,
  StoreUpdateCompany,
  StoreUpdateEmployee,
  SpendingPeriod,
} from "@/types"
import { toQueryEmployee } from "@/lib/util/to-query-employee"

// Every company route acts on the signed-in customer's own company
// (/store/companies/me). The backend checks the caller's role on each call;
// the storefront only uses permissions to decide what to show.

export const retrieveMembership =
  async (): Promise<CompanyMembership | null> => {
    const headers = await getAuthHeaders()
    if (!("authorization" in headers)) return null

    const { membership } = await sdk.client.fetch<StoreMembershipResponse>(
      `/store/companies/me/membership`,
      {
        method: "GET",
        headers,
      },
    )

    return membership
  }

/** The company's net terms, or null for a guest, a customer outside a company, or no terms. */
export const retrieveCompanyCredit =
  async (): Promise<StoreCompanyCreditResponse["company_credit"]> => {
    const headers = await getAuthHeaders()
    if (!("authorization" in headers)) return null

    const membership = await retrieveMembership()
    if (!membership) return null

    const { company_credit } =
      await sdk.client.fetch<StoreCompanyCreditResponse>(
        `/store/companies/me/credit`,
        {
          method: "GET",
          headers,
        },
      )

    return company_credit
  }

export const canPayByInvoice = async (): Promise<boolean> => {
  const credit = await retrieveCompanyCredit()
  return credit?.status === "active"
}

export const retrieveMyCompany = async (): Promise<ModuleCompany | null> => {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) return null

  const { company } = await sdk.client.fetch<StoreMyCompanyResponse>(
    `/store/companies/me`,
    {
      method: "GET",
      headers,
    },
  )

  return company
}

/** Needs the manage_employees permission. */
export const listEmployees = async (): Promise<QueryEmployee[]> => {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) return []

  const { employees } = await sdk.client.fetch<StoreEmployeesResponse>(
    `/store/companies/me/employees`,
    {
      method: "GET",
      query: { limit: 100 },
      headers,
    },
  )

  return employees.map(toQueryEmployee)
}

/**
 * Company signup. `token` is either a registration token (the customer is
 * created with the company, so `data.customer` is required) or the token of a
 * signed-in customer without a company.
 */
export const createCompany = async (
  data: StoreCreateCompany,
  token?: string,
): Promise<ModuleCompany> => {
  const headers = token
    ? { authorization: `Bearer ${token}` }
    : await getAuthHeaders()

  const { company } = await sdk.client.fetch<StoreCompanyResponse>(
    `/store/companies`,
    {
      method: "POST",
      body: data,
      headers,
    },
  )

  return company
}

export const updateCompany = async (
  data: StoreUpdateCompany,
): Promise<ModuleCompany> => {
  const { company } = await sdk.client.fetch<StoreCompanyResponse>(
    `/store/companies/me`,
    {
      method: "POST",
      body: data,
      headers: await getAuthHeaders(),
    },
  )

  return company
}

export const updateEmployee = async (
  employeeId: string,
  data: StoreUpdateEmployee,
): Promise<QueryEmployee> => {
  const { employee } = await sdk.client.fetch<StoreEmployeeResponse>(
    `/store/companies/me/employees/${employeeId}`,
    {
      method: "POST",
      body: data,
      headers: await getAuthHeaders(),
    },
  )

  return toQueryEmployee(employee)
}

export const deleteEmployee = async (employeeId: string) => {
  await sdk.client.fetch(`/store/companies/me/employees/${employeeId}`, {
    method: "DELETE",
    headers: await getAuthHeaders(),
  })
}

export const retrieveSpending = async (
  currencyCode: string,
): Promise<EmployeeSpending | null> => {
  const headers = await getAuthHeaders()
  if (!("authorization" in headers)) return null

  const membership = await retrieveMembership()
  if (!membership) return null

  const { spending } = await sdk.client.fetch<{ spending: EmployeeSpending }>(
    `/store/companies/me/spending`,
    {
      method: "GET",
      query: { currency_code: currencyCode },
      headers,
    },
  )

  return spending
}

export const setSpendingLimit = async (
  employeeId: string,
  data: { amount: number; currency_code: string; period?: SpendingPeriod | null },
): Promise<QueryEmployee> => {
  const { employee } = await sdk.client.fetch<StoreEmployeeResponse>(
    `/store/companies/me/employees/${employeeId}/spending-limits`,
    {
      method: "POST",
      body: data,
      headers: await getAuthHeaders(),
    },
  )

  return toQueryEmployee(employee)
}

export const deleteSpendingLimit = async (
  employeeId: string,
  currencyCode: string,
) => {
  await sdk.client.fetch(
    `/store/companies/me/employees/${employeeId}/spending-limits/${currencyCode}`,
    {
      method: "DELETE",
      headers: await getAuthHeaders(),
    },
  )
}
