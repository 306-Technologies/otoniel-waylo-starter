import { defineLink } from "@medusajs/framework/utils"
import CustomerModule from "@medusajs/medusa/customer"
import CompanyModule from "../modules/company"

// Read-only: stored as company.customer_group_id, so no link table. Query it
// from the company side (`customer_group.*` on a company).
export default defineLink(
  {
    linkable: CompanyModule.linkable.company,
    field: "customer_group_id",
  },
  CustomerModule.linkable.customerGroup,
  { readOnly: true },
)
