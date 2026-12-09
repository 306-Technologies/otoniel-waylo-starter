import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MathBN } from "@medusajs/framework/utils"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import type { EmployeeSpending } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import { remainingSpend, resolveSpendingSettings } from "./evaluate-spending"
import { getSpendingWindow } from "./spending-period"

export type GetEmployeeSpendingInput = {
  company_id: string
  employee_id: string
  customer_id: string
  // Defaults to the company's currency.
  currency_code?: string
  now?: Date
}

export type EmployeeSpendingState = {
  spending: EmployeeSpending
  has_limit_in_other_currency: boolean
  require_limit_currency_match: boolean
}

type OrderSummaryRow = {
  summary: { original_order_total?: BigNumberValue | null } | null
}

// The buyer's limit and spend in one currency for the current period (ADR
// 0004). Spend is the total at placement of their orders in that currency,
// excluding canceled orders and draft orders (quotes).
export async function getEmployeeSpending(
  container: MedusaContainer,
  input: GetEmployeeSpendingInput
): Promise<EmployeeSpendingState> {
  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)

  const [company, limits, tenant] = await Promise.all([
    companies.retrieveCompany(input.company_id, {
      select: ["id", "currency_code", "settings_override"],
    }),
    companies.listSpendingLimits(
      { employee: { id: input.employee_id } },
      { select: ["id", "amount", "currency_code", "period"] }
    ),
    getB2BSettings(container),
  ])
  const settings = resolveSpendingSettings(tenant, company.settings_override)
  const currencyCode = (
    input.currency_code ?? company.currency_code
  ).toLowerCase()
  const limit = limits.find((row) => row.currency_code === currencyCode)
  const period = limit?.period ?? settings.default_period
  const window = getSpendingWindow(period, input.now ?? new Date(), {
    timeZone: settings.timezone,
    weekStart: settings.week_starts_on,
  })

  const { data } = await query.graph({
    entity: "order",
    fields: ["id", "summary"],
    filters: {
      customer_id: input.customer_id,
      currency_code: currencyCode,
      is_draft_order: false,
      status: { $ne: "canceled" },
      ...(window
        ? { created_at: { $gte: window.start, $lt: window.end } }
        : {}),
    },
  })
  const orders: OrderSummaryRow[] = data
  const spent = orders
    .reduce(
      (sum, order) =>
        MathBN.add(sum, order.summary?.original_order_total ?? 0),
      MathBN.convert(0)
    )
    .toNumber()
  const amount = limit ? MathBN.convert(limit.amount).toNumber() : null

  return {
    spending: {
      currency_code: currencyCode,
      limit: amount,
      period,
      period_start: window?.start.toISOString() ?? null,
      period_end: window?.end.toISOString() ?? null,
      spent,
      remaining: remainingSpend(amount, spent),
      over_limit_action: settings.over_limit_action,
    },
    has_limit_in_other_currency: limits.some(
      (row) => row.currency_code !== currencyCode
    ),
    require_limit_currency_match: settings.require_limit_currency_match,
  }
}
