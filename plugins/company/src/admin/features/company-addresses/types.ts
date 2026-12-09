import type { AdminApiComponents, AdminApiOperations } from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type CompanyAddress = Schemas["CompanyAddress"]
export type CompanyAddressType = Schemas["CompanyAddressType"]
export type CreateAddressBody = Schemas["CreateCompanyAddress"]
export type UpdateAddressBody = Schemas["UpdateCompanyAddress"]
export type ListAddressesResponse =
  AdminApiOperations["adminListCompanyAddresses"]["responses"]["200"]["content"]["application/json"]
