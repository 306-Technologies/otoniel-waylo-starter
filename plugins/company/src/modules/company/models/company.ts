import { model } from "@medusajs/framework/utils"
import type {
  CompanySettingsOverride,
  CompanyStatus,
} from "@waylo-commerce/types"
import CompanyCredit from "./company-credit"
import Employee from "./employee"
import SalesRepAssignment from "./sales-rep-assignment"

const COMPANY_STATUSES: CompanyStatus[] = [
  "pending",
  "active",
  "suspended",
]

const Company = model
  .define("company", {
    id: model.id({ prefix: "comp" }).primaryKey(),
    name: model.text().searchable(),
    email: model.text().searchable(),
    phone: model.text().nullable(),
    tax_id: model.text().nullable(),
    currency_code: model.text(),
    status: model.enum(COMPANY_STATUSES).default("active"),
    // Read-only link to the native customer group (links/company-customer-group.ts).
    // A column, not a link table, so the 1:1 is a unique index.
    customer_group_id: model.text().unique(),
    settings_override: model.json<CompanySettingsOverride>().nullable(),
    metadata: model.json().nullable(),
    employees: model.hasMany(() => Employee, { mappedBy: "company" }),
    sales_rep_assignments: model.hasMany(() => SalesRepAssignment, {
      mappedBy: "company",
    }),
    credit: model
      .hasOne(() => CompanyCredit, { mappedBy: "company" })
      .nullable(),
  })
  .cascades({ delete: ["sales_rep_assignments", "credit"] })

export default Company
