import { sdk } from "../../lib/sdk"
import type {
  CompanyResponse,
  CreateCompanyBody,
  ListCompaniesQuery,
  ListCompaniesResponse,
  UpdateCompanyBody,
} from "./types"

export const companiesApi = {
  list: (query: ListCompaniesQuery) =>
    sdk.client.fetch<ListCompaniesResponse>("/admin/companies", { query }),
  retrieve: (id: string) =>
    sdk.client.fetch<CompanyResponse>(`/admin/companies/${id}`),
  create: (body: CreateCompanyBody) =>
    sdk.client.fetch<CompanyResponse>("/admin/companies", {
      method: "POST",
      body,
    }),
  update: (id: string, body: UpdateCompanyBody) =>
    sdk.client.fetch<CompanyResponse>(`/admin/companies/${id}`, {
      method: "POST",
      body,
    }),
  delete: (id: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(`/admin/companies/${id}`, {
      method: "DELETE",
    }),
}
