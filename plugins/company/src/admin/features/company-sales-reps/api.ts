import { sdk } from "../../lib/sdk"
import type {
  CompanyDraftOrder,
  CreateCompanyDraftOrder,
  ListSalesRepsResponse,
  SalesRep,
} from "./types"

const base = (companyId: string) => `/admin/companies/${companyId}/sales-reps`

const PAGE = 100

export const companySalesRepsApi = {
  list: async (companyId: string): Promise<ListSalesRepsResponse> => {
    const first = await sdk.client.fetch<ListSalesRepsResponse>(base(companyId), {
      query: { limit: PAGE, offset: 0, order: "id" },
    })
    const salesReps = [...first.sales_reps]
    while (salesReps.length < first.count) {
      const next = await sdk.client.fetch<ListSalesRepsResponse>(base(companyId), {
        query: { limit: PAGE, offset: salesReps.length, order: "id" },
      })
      if (!next.sales_reps.length) {
        break
      }
      salesReps.push(...next.sales_reps)
    }
    return { ...first, sales_reps: salesReps, limit: salesReps.length, offset: 0 }
  },
  assign: (companyId: string, userId: string) =>
    sdk.client.fetch<{ sales_rep: SalesRep }>(base(companyId), {
      method: "POST",
      body: { user_id: userId },
    }),
  remove: (companyId: string, userId: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(`${base(companyId)}/${userId}`, {
      method: "DELETE",
    }),
  startOrder: (companyId: string, body: CreateCompanyDraftOrder) =>
    sdk.client.fetch<{ draft_order: CompanyDraftOrder }>(
      `/admin/companies/${companyId}/draft-orders`,
      { method: "POST", body }
    ),
  me: () => sdk.admin.user.me({ fields: "id" }),
  listRegions: () =>
    sdk.admin.region.list({ limit: 100, fields: "id,name,currency_code" }),
  // Native admin user search, for picking who to assign.
  searchUsers: (q: string) =>
    sdk.admin.user.list({
      q,
      limit: 10,
      fields: "id,email,first_name,last_name",
    }),
}
