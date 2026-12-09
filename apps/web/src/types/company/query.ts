import {
  CompanyPermission,
  EmployeeCustomer,
  ModuleCompany,
  ModuleEmployee,
} from "./module"

export type QueryEmployee = ModuleEmployee & {
  customer: EmployeeCustomer
  company?: QueryCompany
}

export type QueryCompany = ModuleCompany & {
  employees?: QueryEmployee[]
}

/**
 * The signed-in customer's own employee record, with what their role allows.
 * Built from the membership route, which has no timestamps or limits. Read
 * the buyer's limit from `retrieveSpending`.
 */
export type CurrentEmployee = Omit<
  QueryEmployee,
  "created_at" | "updated_at" | "spending_limits"
> & {
  company: QueryCompany
  permissions: CompanyPermission[]
}
