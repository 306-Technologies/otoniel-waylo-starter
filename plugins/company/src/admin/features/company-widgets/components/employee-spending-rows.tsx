import { SectionRow } from "@medusajs/dashboard/components"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { periodLabel } from "../../company-employees/schemas/spending-limit-form.schema"
import { useEmployeeSpending } from "../queries"

const money = (amount: number, currencyCode: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currencyCode,
  }).format(amount)

// One limit as native section rows, with the spend checkout counts.
export const EmployeeSpendingRows = ({
  companyId,
  employeeId,
  currencyCode,
}: {
  companyId: string
  employeeId: string
  currencyCode: string
}) => {
  const { data, isLoading, isError } = useEmployeeSpending(
    companyId,
    employeeId,
    currencyCode
  )
  const spending = data?.spending
  const label = `Spending limit (${currencyCode.toUpperCase()})`

  if (isLoading) {
    return <SectionRow title={label} value="Loading…" />
  }

  if (isError || !spending || spending.limit === null) {
    return <SectionRow title={label} value="-" />
  }

  return (
    <>
      <SectionRow
        title={label}
        value={`${money(spending.spent, currencyCode)} of ${money(spending.limit, currencyCode)} used, ${money(spending.remaining ?? 0, currencyCode)} left`}
      />
      <SectionRow
        title="Resets"
        value={
          spending.period_end
            ? `${periodLabel(spending.period)}, next ${formatDateAndTime(spending.period_end)}`
            : periodLabel(spending.period)
        }
      />
    </>
  )
}
