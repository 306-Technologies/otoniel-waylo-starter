import type {
  AdminApiComponents,
  AdminApiOperations,
} from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type AdminCompany = Schemas["AdminCompany"]
export type CompanyStatus = Schemas["CompanyStatus"]
export type CompanySettingsOverride = NonNullable<
  Schemas["CompanySettingsOverride"]
>
export type CreateCompanyBody = Schemas["AdminCreateCompany"]
export type UpdateCompanyBody = Schemas["AdminUpdateCompany"]

export type ListCompaniesQuery = NonNullable<
  AdminApiOperations["adminListCompanies"]["parameters"]["query"]
>
export type ListCompaniesResponse =
  AdminApiOperations["adminListCompanies"]["responses"]["200"]["content"]["application/json"]
export type CompanyResponse = { company: AdminCompany }
