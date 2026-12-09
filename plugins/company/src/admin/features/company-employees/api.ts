import { sdk } from "../../lib/sdk"
import type {
  CompanyRole,
  Employee,
  ListEmployeesResponse,
  SetSpendingLimit,
} from "./types"

const base = (companyId: string) => `/admin/companies/${companyId}/employees`

export const companyEmployeesApi = {
  list: (companyId: string, includeRemoved: boolean) =>
    sdk.client.fetch<ListEmployeesResponse>(base(companyId), {
      query: {
        limit: 100,
        ...(includeRemoved ? { status: ["invited", "active", "removed"] } : {}),
      },
    }),
  add: (companyId: string, body: { customer_id: string; role?: CompanyRole }) =>
    sdk.client.fetch<{ employee: Employee }>(base(companyId), {
      method: "POST",
      body,
    }),
  updateRole: (companyId: string, id: string, role: CompanyRole) =>
    sdk.client.fetch<{ employee: Employee }>(`${base(companyId)}/${id}`, {
      method: "POST",
      body: { role },
    }),
  setSpendingLimit: (companyId: string, id: string, body: SetSpendingLimit) =>
    sdk.client.fetch<{ employee: Employee }>(
      `${base(companyId)}/${id}/spending-limits`,
      { method: "POST", body }
    ),
  deleteSpendingLimit: (companyId: string, id: string, currencyCode: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(
      `${base(companyId)}/${id}/spending-limits/${currencyCode}`,
      { method: "DELETE" }
    ),
  remove: (companyId: string, id: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(`${base(companyId)}/${id}`, {
      method: "DELETE",
    }),
  // Native admin customer search, for picking who to add.
  searchCustomers: (q: string) =>
    sdk.admin.customer.list({
      q,
      limit: 10,
      fields: "id,email,first_name,last_name",
    }),
}
