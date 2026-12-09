import { Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { periodLabel } from "../../company-employees/schemas/spending-limit-form.schema"
import { useEmployeeSpending } from "../queries"

const money = (amount: number, currencyCode: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currencyCode,
  }).format(amount)

// One limit with what the employee has spent against it this period, from
// the same calculation checkout uses.
export const EmployeeSpendingLine = ({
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

  if (isLoading) {
    return (
      <Text size="small" className="text-ui-fg-subtle">
        Loading…
      </Text>
    )
  }

  if (isError || !spending || spending.limit === null) {
    return null
  }

  const used = spending.limit > 0 ? Math.min(spending.spent / spending.limit, 1) : 1

  return (
    <div className="flex flex-col gap-y-1">
      <div className="flex items-center justify-between">
        <Text size="small" weight="plus">
          {money(spending.spent, currencyCode)} of{" "}
          {money(spending.limit, currencyCode)}
        </Text>
        <Text size="small" className="text-ui-fg-subtle">
          {money(spending.remaining ?? 0, currencyCode)} left
        </Text>
      </div>
      <div className="bg-ui-bg-subtle h-1.5 w-full overflow-hidden rounded-full">
        <div
          className={
            used >= 1
              ? "bg-ui-tag-red-icon h-full"
              : "bg-ui-tag-blue-icon h-full"
          }
          style={{ width: `${Math.round(used * 100)}%` }}
        />
      </div>
      <Text size="xsmall" className="text-ui-fg-subtle">
        {periodLabel(spending.period)}
        {spending.period_end
          ? ` · resets ${formatDateAndTime(spending.period_end)}`
          : ""}
      </Text>
    </div>
  )
}
