import { defineLink } from "@medusajs/framework/utils"
import UserModule from "@medusajs/medusa/user"
import CompanyModule from "../modules/company"

// Read-only: stored as sales_rep_assignment.user_id, so no link table. It
// resolves from the assignment side only.
export default defineLink(
  {
    linkable: CompanyModule.linkable.salesRepAssignment,
    field: "user_id",
  },
  UserModule.linkable.user,
  { readOnly: true },
)
