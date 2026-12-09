import { MathBN } from "@medusajs/framework/utils"
import type {
  B2BSettings,
  CompanySettingsOverride,
  OverLimitAction,
  SpendingPeriod,
} from "@waylo-commerce/types"
import type { WeekStart } from "./spending-period"

export type SpendingSettings = {
  default_period: SpendingPeriod
  week_starts_on: WeekStart
  timezone: string
  over_limit_action: OverLimitAction
  require_limit_currency_match: boolean
}

export type SpendingCheck = {
  limit: number | null
  spent: number
  cart_total: number
  has_limit_in_other_currency: boolean
  require_limit_currency_match: boolean
}

export type SpendingBreach =
  | "spending_limit_exceeded"
  | "spending_limit_currency_mismatch"

type TenantSpendingSettings = Pick<
  B2BSettings,
  | "spending.default_period"
  | "spending.week_starts_on"
  | "spending.timezone"
  | "spending.over_limit_action"
  | "spending.require_limit_currency_match"
>

export function resolveSpendingSettings(
  settings: TenantSpendingSettings,
  override: CompanySettingsOverride | null
): SpendingSettings {
  return {
    default_period:
      override?.["spending.default_period"] ??
      settings["spending.default_period"],
    week_starts_on: settings["spending.week_starts_on"],
    timezone: settings["spending.timezone"],
    over_limit_action:
      override?.["spending.over_limit_action"] ??
      settings["spending.over_limit_action"],
    require_limit_currency_match:
      override?.["spending.require_limit_currency_match"] ??
      settings["spending.require_limit_currency_match"],
  }
}

export function remainingSpend(limit: number | null, spent: number) {
  if (limit === null) {
    return null
  }

  const remaining = MathBN.sub(limit, spent)

  return MathBN.gt(remaining, 0) ? remaining.toNumber() : 0
}

export function evaluateSpending({
  limit,
  spent,
  cart_total,
  has_limit_in_other_currency,
  require_limit_currency_match,
}: SpendingCheck): SpendingBreach | null {
  if (limit === null) {
    return require_limit_currency_match && has_limit_in_other_currency
      ? "spending_limit_currency_mismatch"
      : null
  }

  return MathBN.gt(MathBN.add(spent, cart_total), limit)
    ? "spending_limit_exceeded"
    : null
}
