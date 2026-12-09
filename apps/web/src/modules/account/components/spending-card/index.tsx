import { convertToLocale } from "@/lib/util/money"
import {
  AccountCard,
  DetailRow,
  Progress,
} from "@/modules/account/components/account-card"
import type { EmployeeSpending, SpendingPeriod } from "@/types"
import { formatDateAndTime } from "@waylo-commerce/utils"

export const PERIOD_LABELS: Record<SpendingPeriod, string> = {
  none: "Never resets",
  daily: "Daily",
  weekly: "Weekly",
  monthly: "Monthly",
  quarterly: "Quarterly",
  yearly: "Yearly",
}

/** What the buyer can still spend this period (Figma "Card/Spending limit"). */
const SpendingCard = ({ spending }: { spending: EmployeeSpending }) => {
  const money = (amount: number) =>
    convertToLocale({ amount, currency_code: spending.currency_code })
  const period = PERIOD_LABELS[spending.period]

  if (spending.limit === null) {
    return (
      <AccountCard title="Spending limit" testId="spending-card">
        <p className="text-ui text-muted-foreground">
          You have no spending limit in {spending.currency_code.toUpperCase()}.
        </p>
      </AccountCard>
    )
  }

  const remaining = spending.remaining ?? 0

  return (
    <AccountCard
      title="Spending limit"
      aside={spending.period === "none" ? undefined : period}
      testId="spending-card"
    >
      <p className="flex flex-wrap items-baseline gap-2">
        <span className="font-display text-5xl leading-none">
          {money(remaining)}
        </span>
        <span className="text-sm text-muted-foreground">remaining</span>
      </p>
      <Progress
        label="Budget left"
        percent={spending.limit > 0 ? (remaining / spending.limit) * 100 : 0}
      />
      <DetailRow label="Limit">{money(spending.limit)}</DetailRow>
      <DetailRow label="Spent">{money(spending.spent)}</DetailRow>
      <DetailRow label="Remaining">{money(remaining)}</DetailRow>
      <hr className="border-border" />
      <DetailRow label="Resets">
        {spending.period_end
          ? `${period}, next ${formatDateAndTime(spending.period_end)}`
          : period}
      </DetailRow>
    </AccountCard>
  )
}

export default SpendingCard
