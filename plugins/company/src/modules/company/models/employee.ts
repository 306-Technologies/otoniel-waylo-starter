import { model } from "@medusajs/framework/utils"
import type { CompanyRole, EmployeeStatus } from "@waylo-commerce/types"
import Company from "./company"
import SpendingLimit from "./spending-limit"

const ROLES: CompanyRole[] = [
  "owner",
  "admin",
  "buyer",
  "viewer",
]

const STATUSES: EmployeeStatus[] = [
  "invited",
  "active",
  "removed",
]

// Removed employees stay as rows (not soft-deleted) so order history and audit
// keep them. "Is this customer in a company" means a row that isn't removed.
const Employee = model
  .define("employee", {
    id: model.id({ prefix: "emp" }).primaryKey(),
    // Read-only link to the native customer (links/employee-customer.ts). A
    // column, not a link table, so the index below can enforce one company
    // per customer in the database.
    customer_id: model.text(),
    role: model.enum(ROLES),
    status: model.enum(STATUSES).default("active"),
    company: model.belongsTo(() => Company, { mappedBy: "employees" }),
    spending_limits: model.hasMany(() => SpendingLimit, {
      mappedBy: "employee",
    }),
  })
  .cascades({ delete: ["spending_limits"] })
  .indexes([
    {
      name: "IDX_employee_one_company_per_customer",
      on: ["customer_id"],
      unique: true,
      where: "status != 'removed'",
    },
  ])

export default Employee
