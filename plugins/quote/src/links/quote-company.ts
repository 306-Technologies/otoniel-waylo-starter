import { defineLink } from "@medusajs/framework/utils"
import CompanyModule from "@waylo-commerce/company/modules/company"
import QuoteModule from "../modules/quote"

// Read-only, stored as quote.company_id. The starter reached the company
// through customer.employee, which our company link can't resolve from the
// customer side.
export default defineLink(
  { linkable: QuoteModule.linkable.quote, field: "company_id" },
  CompanyModule.linkable.company,
  { readOnly: true },
)
