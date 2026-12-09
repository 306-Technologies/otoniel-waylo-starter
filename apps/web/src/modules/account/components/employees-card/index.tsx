import { AccountCard } from "@/modules/account/components/account-card"
import Employee from "@/modules/account/components/employees-card/employee"
import { FEATURES } from "@/lib/features"
import type { CurrentEmployee } from "@/types"

const HEAD =
  "font-mono text-2xs font-medium uppercase tracking-wider text-muted-foreground"

/** The company's people with their role and limit (Figma "Card/Employees"). */
const EmployeesCard = ({
  currentEmployee,
}: {
  currentEmployee: CurrentEmployee
}) => {
  const employees = (currentEmployee.company.employees ?? [])
    .filter((employee) => employee.status !== "removed")
    .sort((a) => (a.id === currentEmployee.id ? -1 : 1))

  return (
    <AccountCard
      title="Employees"
      aside={`${employees.length} ${
        employees.length === 1 ? "person" : "people"
      }`}
      testId="employees-card"
    >
      <div className="flex flex-col">
        <div className="hidden items-center gap-4 border-b border-border pb-2 small:flex">
          <span className={`flex-1 ${HEAD}`}>Name</span>
          <span className={`w-28 ${HEAD}`}>Role</span>
          {FEATURES.spendingLimits && (
            <span className={`w-36 text-right ${HEAD}`}>Spending limit</span>
          )}
          <span className="w-8" />
        </div>
        {employees.map((employee) => (
          <Employee
            key={employee.id}
            employee={employee}
            currentEmployee={currentEmployee}
          />
        ))}
      </div>
    </AccountCard>
  )
}

export default EmployeesCard
