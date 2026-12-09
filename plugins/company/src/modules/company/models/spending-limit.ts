import { model } from "@medusajs/framework/utils"
import type { SpendingPeriod } from "@waylo-commerce/types"
import Employee from "./employee"

const PERIODS: SpendingPeriod[] = [
  "none",
  "daily",
  "weekly",
  "monthly",
  "quarterly",
  "yearly",
]

// No limit in a currency means no row, never an amount of 0. A null period
// uses the company or tenant `spending.default_period`.
const SpendingLimit = model
  .define("spending_limit", {
    id: model.id({ prefix: "spl" }).primaryKey(),
    amount: model.bigNumber(),
    currency_code: model.text(),
    period: model.enum(PERIODS).nullable(),
    employee: model.belongsTo(() => Employee, { mappedBy: "spending_limits" }),
  })
  .indexes([
    {
      name: "IDX_spending_limit_one_per_currency",
      on: ["employee_id", "currency_code"],
      unique: true,
      where: "deleted_at IS NULL",
    },
  ])

export default SpendingLimit
