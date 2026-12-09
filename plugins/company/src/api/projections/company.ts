import type { InferTypeOf } from "@medusajs/framework/types"
import type {
  AdminApiComponents,
  StoreApiComponents,
} from "@waylo-commerce/types"
import type { Company } from "../../modules/company/models"

export type AdminCompanyResponse = AdminApiComponents["schemas"]["AdminCompany"]
export type StoreCompanyResponse = StoreApiComponents["schemas"]["StoreCompany"]

type CompanyRecord = Pick<
  InferTypeOf<typeof Company>,
  | "id"
  | "name"
  | "email"
  | "phone"
  | "tax_id"
  | "currency_code"
  | "status"
  | "customer_group_id"
  | "settings_override"
  | "metadata"
  | "created_at"
  | "updated_at"
>

export const adminCompanyFields = [
  "id",
  "name",
  "email",
  "phone",
  "tax_id",
  "currency_code",
  "status",
  "customer_group_id",
  "settings_override",
  "metadata",
  "created_at",
  "updated_at",
] satisfies (keyof CompanyRecord)[]

export function toAdminCompany(company: CompanyRecord): AdminCompanyResponse {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phone: company.phone,
    tax_id: company.tax_id,
    currency_code: company.currency_code,
    status: company.status,
    customer_group_id: company.customer_group_id,
    settings_override: company.settings_override,
    metadata: company.metadata,
    created_at: new Date(company.created_at).toISOString(),
    updated_at: new Date(company.updated_at).toISOString(),
  }
}

// Buyers don't see the customer group, settings overrides, or metadata.
export function toStoreCompany(company: CompanyRecord): StoreCompanyResponse {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    phone: company.phone,
    tax_id: company.tax_id,
    currency_code: company.currency_code,
    status: company.status,
    created_at: new Date(company.created_at).toISOString(),
    updated_at: new Date(company.updated_at).toISOString(),
  }
}
