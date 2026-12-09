import { model } from "@medusajs/framework/utils"

// A net-terms order and the due date fixed when it was placed, so later
// changes to the company's terms don't move it. Plain columns, like
// sales_rep_order; the open balance is read from the order itself.
// `settled_at` is set once the order is fully paid, so balances skip it.
const NetTermsOrder = model.define("net_terms_order", {
  id: model.id({ prefix: "ntord" }).primaryKey(),
  order_id: model.text().unique(),
  company_id: model.text().index(),
  terms_days: model.number(),
  due_at: model.dateTime(),
  settled_at: model.dateTime().nullable(),
})

export default NetTermsOrder
