import type { AdminApiComponents, AdminApiOperations } from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type Employee = Schemas["Employee"]
export type CompanyRole = Schemas["CompanyRole"]
export type SpendingLimit = Schemas["SpendingLimit"]
export type SpendingPeriod = Schemas["SpendingPeriod"]
export type SetSpendingLimit = Schemas["SetSpendingLimit"]
export type ListEmployeesResponse =
  AdminApiOperations["adminListCompanyEmployees"]["responses"]["200"]["content"]["application/json"]
