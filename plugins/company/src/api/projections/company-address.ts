import type { InferTypeOf } from "@medusajs/framework/types"
import type { AdminApiComponents } from "@waylo-commerce/types"
import type { CompanyAddress } from "../../modules/company/models"

export type CompanyAddressResponse =
  AdminApiComponents["schemas"]["CompanyAddress"]

type CompanyAddressRecord = Omit<InferTypeOf<typeof CompanyAddress>, "deleted_at">

export const companyAddressFields = [
  "id",
  "company_id",
  "type",
  "is_default",
  "first_name",
  "last_name",
  "company",
  "address_1",
  "address_2",
  "city",
  "province",
  "postal_code",
  "country_code",
  "phone",
  "metadata",
  "created_at",
  "updated_at",
] satisfies (keyof CompanyAddressRecord)[]

export function toCompanyAddress(
  address: CompanyAddressRecord
): CompanyAddressResponse {
  return {
    id: address.id,
    company_id: address.company_id,
    type: address.type,
    is_default: address.is_default,
    first_name: address.first_name,
    last_name: address.last_name,
    company: address.company,
    address_1: address.address_1,
    address_2: address.address_2,
    city: address.city,
    province: address.province,
    postal_code: address.postal_code,
    country_code: address.country_code,
    phone: address.phone,
    metadata: address.metadata,
    created_at: new Date(address.created_at).toISOString(),
    updated_at: new Date(address.updated_at).toISOString(),
  }
}
