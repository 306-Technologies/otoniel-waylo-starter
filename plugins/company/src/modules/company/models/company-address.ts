import { model } from "@medusajs/framework/utils"
import type { CompanyAddressType } from "@waylo-commerce/types"

const ADDRESS_TYPES: CompanyAddressType[] = [
  "billing",
  "shipping",
]

const CompanyAddress = model
  .define("company_address", {
    id: model.id({ prefix: "caddr" }).primaryKey(),
    // A plain column, not a relationship: the native address field `company`
    // (the company name on the label) would clash with a `company` relation.
    company_id: model.text().index(),
    type: model.enum(ADDRESS_TYPES),
    is_default: model.boolean().default(false),
    // Same fields as the native customer address.
    first_name: model.text().nullable(),
    last_name: model.text().nullable(),
    company: model.text().nullable(),
    address_1: model.text().nullable(),
    address_2: model.text().nullable(),
    city: model.text().nullable(),
    province: model.text().nullable(),
    postal_code: model.text().nullable(),
    country_code: model.text().nullable(),
    phone: model.text().nullable(),
    metadata: model.json().nullable(),
  })
  .indexes([
    {
      // One default address per type per company.
      name: "IDX_company_address_one_default_per_type",
      on: ["company_id", "type"],
      unique: true,
      where: "is_default = true",
    },
  ])

export default CompanyAddress
