import { model } from "@medusajs/framework/utils"
import Company from "./company"

const SalesRepAssignment = model
  .define("sales_rep_assignment", {
    id: model.id({ prefix: "srep" }).primaryKey(),
    // Read-only link to the admin user (links/sales-rep-assignment-user.ts).
    user_id: model.text(),
    company: model.belongsTo(() => Company, {
      mappedBy: "sales_rep_assignments",
    }),
  })
  .indexes([
    {
      name: "IDX_sales_rep_assignment_user_company",
      on: ["user_id", "company_id"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])

export default SalesRepAssignment
