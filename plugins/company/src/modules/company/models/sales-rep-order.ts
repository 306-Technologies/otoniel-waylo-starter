import { model } from "@medusajs/framework/utils"

// Which sales rep started an order. Plain columns, not a module link:
// Medusa's deleteUsersWorkflow removes every link of a deleted user, and
// this record must outlive the rep's admin account.
const SalesRepOrder = model.define("sales_rep_order", {
  id: model.id({ prefix: "srord" }).primaryKey(),
  order_id: model.text().unique(),
  user_id: model.text().index(),
  company_id: model.text().index(),
})

export default SalesRepOrder
