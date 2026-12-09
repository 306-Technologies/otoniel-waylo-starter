import { convertToLocale } from "@/lib/util/money"
import { ROLE_LABELS } from "@/modules/account/components/account-header"
import type { EmployeeSpending, StoreCompanyCredit } from "@/types"
import type { B2BCustomer } from "@/types/global"

import { OverviewCard } from "./card"

const PER: Record<EmployeeSpending["period"], string> = {
  none: "",
  daily: " / day",
  weekly: " / week",
  monthly: " / month",
  quarterly: " / quarter",
  yearly: " / year",
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("")

/** The buyer's company: terms, their role, their spending limit and the team size. */
const CompanyCard = ({
  customer,
  credit,
  spending,
}: {
  customer: B2BCustomer
  credit: StoreCompanyCredit | null
  spending: EmployeeSpending | null
}) => {
  const employee = customer.employee
  if (!employee) return null
  const { company } = employee
  const canManage = employee.permissions.includes("manage_company")

  const terms = [
    "Trade",
    credit?.status === "active" ? `Net ${credit.terms_days}` : null,
    company.currency_code.toUpperCase(),
  ].filter(Boolean)

  const rows: [string, string][] = [
    ["Your role", ROLE_LABELS[employee.role]],
    [
      "Spending limit",
      spending?.limit != null
        ? `${convertToLocale({
            amount: spending.limit,
            currency_code: spending.currency_code,
          })}${PER[spending.period]}`
        : "None",
    ],
  ]
  if (company.employees) {
    const count = company.employees.length
    rows.push(["Team", `${count} ${count === 1 ? "person" : "people"}`])
  }

  return (
    <OverviewCard
      title="Company"
      link={{
        href: "/account/company",
        label: canManage ? "Manage" : "View",
      }}
      testId="company-card"
    >
      <div className="flex items-center gap-3 border-b border-border pb-4">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
        >
          {initials(company.name)}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate font-semibold">{company.name}</span>
          <span className="text-xs text-muted-foreground">
            {terms.join(" · ")}
          </span>
        </span>
      </div>
      <dl className="flex flex-col gap-2.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </OverviewCard>
  )
}

export default CompanyCard
