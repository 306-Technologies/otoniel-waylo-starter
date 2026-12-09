import { sdk } from "../../lib/sdk"
import type {
  CompanyAddress,
  CreateAddressBody,
  ListAddressesResponse,
  UpdateAddressBody,
} from "./types"

const base = (companyId: string) => `/admin/companies/${companyId}/addresses`

export const companyAddressesApi = {
  list: (companyId: string) =>
    sdk.client.fetch<ListAddressesResponse>(base(companyId), {
      query: { limit: 100 },
    }),
  create: (companyId: string, body: CreateAddressBody) =>
    sdk.client.fetch<{ address: CompanyAddress }>(base(companyId), {
      method: "POST",
      body,
    }),
  update: (companyId: string, id: string, body: UpdateAddressBody) =>
    sdk.client.fetch<{ address: CompanyAddress }>(`${base(companyId)}/${id}`, {
      method: "POST",
      body,
    }),
  delete: (companyId: string, id: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(`${base(companyId)}/${id}`, {
      method: "DELETE",
    }),
}
