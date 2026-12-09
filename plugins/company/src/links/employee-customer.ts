import { defineLink } from "@medusajs/framework/utils"
import CustomerModule from "@medusajs/medusa/customer"
import CompanyModule from "../modules/company"

// Read-only: stored as employee.customer_id, so no link table. It resolves
// from the employee side only. To find a customer's employee record, filter
// employees by customer_id.
export default defineLink(
  {
    linkable: CompanyModule.linkable.employee,
    field: "customer_id",
  },
  CustomerModule.linkable.customer,
  { readOnly: true },
)
