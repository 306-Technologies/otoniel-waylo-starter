import type { StoreApiComponents } from "@waylo-commerce/types"
import {
  CompanyMembership,
  CompanyOrder,
  ModuleCompany,
  StoreCompanyCredit,
} from "./module"

type Schemas = StoreApiComponents["schemas"]

export type StoreCreateCompany = Schemas["StoreCreateCompany"]
export type StoreUpdateCompany = Schemas["StoreUpdateCompany"]
export type StoreUpdateEmployee = Schemas["UpdateEmployee"]
export type StoreEmployee = Schemas["Employee"]

export type StoreCompanyResponse = {
  company: ModuleCompany
}

export type StoreMyCompanyResponse = {
  company: ModuleCompany | null
}

export type StoreMembershipResponse = {
  membership: CompanyMembership | null
}

export type StoreCompanyCreditResponse = {
  company_credit: StoreCompanyCredit | null
}

export type StoreEmployeeResponse = {
  employee: StoreEmployee
}

export type StoreEmployeesResponse = {
  employees: StoreEmployee[]
  count: number
  limit: number
  offset: number
}

export type StoreCompanyOrdersResponse = {
  orders: CompanyOrder[]
  count: number
  limit: number
  offset: number
}
