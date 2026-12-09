import { sdk } from "../../lib/sdk"
import type {
  CompanyCredit,
  CompanyCreditBalance,
  SetCompanyCredit,
} from "./types"

const base = (companyId: string) => `/admin/companies/${companyId}/credit`

export const companyCreditApi = {
  retrieve: (companyId: string) =>
    sdk.client.fetch<{ company_credit: CompanyCredit | null }>(base(companyId)),
  balance: (companyId: string) =>
    sdk.client.fetch<{ credit_balance: CompanyCreditBalance | null }>(
      `${base(companyId)}/balance`
    ),
  set: (companyId: string, body: SetCompanyCredit) =>
    sdk.client.fetch<{ company_credit: CompanyCredit }>(base(companyId), {
      method: "POST",
      body,
    }),
  remove: (companyId: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(base(companyId), {
      method: "DELETE",
    }),
}
