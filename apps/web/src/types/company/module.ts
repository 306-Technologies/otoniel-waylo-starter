import type { StoreApiComponents } from "@waylo-commerce/types"

type Schemas = StoreApiComponents["schemas"]

export type CompanyRole = Schemas["CompanyRole"]
export type CompanyPermission = Schemas["CompanyPermission"]
export type CompanyMembership = Schemas["CompanyMembership"]
export type CompanyAddress = Schemas["CompanyAddress"]
export type EmployeeCustomer = Schemas["Employee"]["customer"]
export type SpendingLimit = Schemas["SpendingLimit"]
export type SpendingPeriod = Schemas["SpendingPeriod"]
export type EmployeeSpending = Schemas["EmployeeSpending"]
export type StoreCompanyCredit = Schemas["StoreCompanyCredit"]
/** An order as the account order lists show it: the company route's shape, also built from the buyer's own orders. */
export type CompanyOrder = Schemas["CompanyOrder"]

/** A company as the store API returns it. */
export type ModuleCompany = Schemas["StoreCompany"]

/**
 * An employee as the store API returns it, plus `is_admin` (true for the
 * owner and admin roles), which the B2B Starter components read.
 */
export type ModuleEmployee = Omit<Schemas["Employee"], "customer"> & {
  is_admin: boolean
}
