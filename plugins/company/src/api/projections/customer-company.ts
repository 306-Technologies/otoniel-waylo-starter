import type { AdminApiComponents, CompanyRole, CompanyStatus, EmployeeStatus } from "@waylo-commerce/types"
import { toSpendingLimit, type SpendingLimitRow } from "./employee"

export type AdminCustomerCompanyResponse =
  AdminApiComponents["schemas"]["AdminCustomerCompany"]

type EmployeeWithCompany = {
  id: string
  role: CompanyRole
  status: EmployeeStatus
  company: { id: string; name: string; status: CompanyStatus }
  spending_limits?: SpendingLimitRow[]
}

export function toAdminCustomerCompany(
  employee: EmployeeWithCompany
): AdminCustomerCompanyResponse {
  return {
    company_id: employee.company.id,
    company_name: employee.company.name,
    company_status: employee.company.status,
    employee_id: employee.id,
    role: employee.role,
    status: employee.status,
    spending_limits: (employee.spending_limits ?? []).map((limit) =>
      toSpendingLimit(employee.id, limit)
    ),
  }
}
