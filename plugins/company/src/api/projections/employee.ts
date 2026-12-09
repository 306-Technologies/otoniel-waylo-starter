import type { BigNumberValue, MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MathBN,
  MedusaError,
} from "@medusajs/framework/utils"
import type {
  AdminApiComponents,
  CompanyRole,
  EmployeeStatus,
  SpendingPeriod,
} from "@waylo-commerce/types"

export type EmployeeResponse = AdminApiComponents["schemas"]["Employee"]
type SpendingLimitResponse = AdminApiComponents["schemas"]["SpendingLimit"]

// The customer comes through the read-only employee-customer link, so
// employees are read with query.graph rather than the module service.
export const employeeFields = [
  "id",
  "company_id",
  "customer_id",
  "role",
  "status",
  "created_at",
  "updated_at",
  "customer.id",
  "customer.email",
  "customer.first_name",
  "customer.last_name",
  "customer.phone",
  "spending_limits.id",
  "spending_limits.amount",
  "spending_limits.currency_code",
  "spending_limits.period",
  "spending_limits.created_at",
  "spending_limits.updated_at",
]

type EmployeeRow = {
  id: string
  company_id: string
  customer_id: string
  role: CompanyRole
  status: EmployeeStatus
  created_at: Date | string
  updated_at: Date | string
  // Null when the customer account was deleted.
  customer: {
    id: string
    email: string
    first_name: string | null
    last_name: string | null
    phone: string | null
  } | null
  spending_limits?: SpendingLimitRow[]
}

export type SpendingLimitRow = {
  id: string
  amount: BigNumberValue
  currency_code: string
  period: SpendingPeriod | null
  created_at: Date | string
  updated_at: Date | string
}

export function toSpendingLimit(
  employeeId: string,
  limit: SpendingLimitRow
): SpendingLimitResponse {
  return {
    id: limit.id,
    employee_id: employeeId,
    amount: MathBN.convert(limit.amount).toNumber(),
    currency_code: limit.currency_code,
    period: limit.period,
    created_at: new Date(limit.created_at).toISOString(),
    updated_at: new Date(limit.updated_at).toISOString(),
  }
}

export function toEmployee(row: EmployeeRow): EmployeeResponse {
  return {
    id: row.id,
    company_id: row.company_id,
    customer_id: row.customer_id,
    role: row.role,
    status: row.status,
    customer: row.customer
      ? {
          id: row.customer.id,
          email: row.customer.email,
          first_name: row.customer.first_name,
          last_name: row.customer.last_name,
          phone: row.customer.phone,
        }
      : null,
    spending_limits: (row.spending_limits ?? []).map((limit) =>
      toSpendingLimit(row.id, limit)
    ),
    created_at: new Date(row.created_at).toISOString(),
    updated_at: new Date(row.updated_at).toISOString(),
  }
}

export async function listEmployees(
  container: MedusaContainer,
  filters: {
    company_id: string
    id?: string
    status?: EmployeeStatus[]
    role?: CompanyRole[]
  },
  pagination: {
    skip: number
    take: number
    order?: Record<string, string>
  }
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "employee",
    fields: employeeFields,
    filters: {
      company_id: filters.company_id,
      status: filters.status ?? ["invited", "active"],
      ...(filters.id ? { id: filters.id } : {}),
      ...(filters.role ? { role: filters.role } : {}),
    },
    pagination,
  })
  const rows: EmployeeRow[] = data

  return { employees: rows.map(toEmployee), count: metadata?.count ?? rows.length }
}

export async function readEmployeeAfterWrite(
  container: MedusaContainer,
  companyId: string,
  employeeId: string
): Promise<EmployeeResponse> {
  const {
    employees: [employee],
  } = await listEmployees(
    container,
    { company_id: companyId, id: employeeId },
    { skip: 0, take: 1 }
  )

  if (!employee) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Employee ${employeeId} was updated but could not be read back`
    )
  }

  return employee
}
