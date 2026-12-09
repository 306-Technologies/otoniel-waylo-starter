import type { MedusaContainer } from "@medusajs/framework/types"
import {
  ContainerRegistrationKeys,
  MedusaError,
} from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import {
  adminCompanyFields,
  toAdminCompany,
  type AdminCompanyResponse,
} from "./company"

export type SalesRepAssignmentResponse =
  AdminApiComponents["schemas"]["SalesRepAssignment"]

// What `?order=` may sort by. Linked fields aren't sortable here.
export const salesRepAssignmentOrderFields = [
  "id",
  "company_id",
  "user_id",
  "created_at",
]

// The user comes through the read-only assignment-user link, so assignments
// are read with query.graph rather than the module service.
export const salesRepAssignmentFields = [
  "id",
  "company_id",
  "user_id",
  "created_at",
  "user.id",
  "user.email",
  "user.first_name",
  "user.last_name",
]

export type SalesRepAssignmentRow = {
  id: string
  company_id: string
  user_id: string
  created_at: Date | string
  user: {
    id: string
    email: string
    first_name: string | null
    last_name: string | null
  } | null
}

export function toSalesRepAssignment(
  row: SalesRepAssignmentRow
): SalesRepAssignmentResponse {
  return {
    id: row.id,
    company_id: row.company_id,
    user_id: row.user_id,
    user: row.user
      ? {
          id: row.user.id,
          email: row.user.email,
          first_name: row.user.first_name,
          last_name: row.user.last_name,
        }
      : null,
    created_at: new Date(row.created_at).toISOString(),
  }
}

export async function listSalesRepAssignments(
  container: MedusaContainer,
  filters: { company_id: string; id?: string },
  pagination: {
    skip: number
    take: number
    order?: Record<string, string>
  }
) {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "sales_rep_assignment",
    fields: salesRepAssignmentFields,
    filters: {
      company_id: filters.company_id,
      ...(filters.id ? { id: filters.id } : {}),
    },
    pagination,
  })
  const rows: SalesRepAssignmentRow[] = data

  return {
    sales_reps: rows.map(toSalesRepAssignment),
    count: metadata?.count ?? rows.length,
  }
}

export async function readSalesRepAssignmentAfterWrite(
  container: MedusaContainer,
  companyId: string,
  assignmentId: string
): Promise<SalesRepAssignmentResponse> {
  const {
    sales_reps: [assignment],
  } = await listSalesRepAssignments(
    container,
    { company_id: companyId, id: assignmentId },
    { skip: 0, take: 1 }
  )

  if (!assignment) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Sales rep assignment ${assignmentId} was created but could not be read back`
    )
  }

  return assignment
}

type AssignedCompanyRow = {
  company: Parameters<typeof toAdminCompany>[0]
}

export async function listSalesRepCompanies(
  container: MedusaContainer,
  userId: string,
  pagination: {
    skip: number
    take: number
    order?: Record<string, string>
  }
): Promise<{ companies: AdminCompanyResponse[]; count: number }> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data, metadata } = await query.graph({
    entity: "sales_rep_assignment",
    fields: adminCompanyFields.map((field) => `company.${field}`),
    filters: { user_id: userId },
    pagination,
  })
  const rows: AssignedCompanyRow[] = data

  return {
    companies: rows.map((row) => toAdminCompany(row.company)),
    count: metadata?.count ?? rows.length,
  }
}
