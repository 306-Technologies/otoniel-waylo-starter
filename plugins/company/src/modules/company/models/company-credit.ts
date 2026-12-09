import { model } from "@medusajs/framework/utils"
import type { CompanyCreditStatus } from "@waylo-commerce/types"
import Company from "./company"

const STATUSES: CompanyCreditStatus[] = ["active", "on_hold"]

// One per company: the one-to-one gives company_id a unique index among
// rows not deleted. A company without credit settings has no row.
const CompanyCredit = model.define("company_credit", {
  id: model.id({ prefix: "ccred" }).primaryKey(),
  status: model.enum(STATUSES).default("active"),
  credit_limit: model.bigNumber().nullable(),
  currency_code: model.text().nullable(),
  terms_days: model.number(),
  company: model.belongsTo(() => Company, { mappedBy: "credit" }),
})

export default CompanyCredit
