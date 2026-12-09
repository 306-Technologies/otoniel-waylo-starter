import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ListSalesRepsQuery } from "../../../../../schemas/sales-reps"
import type { AdminCompanyResponse } from "../../../../projections/company"
import { listSalesRepCompanies } from "../../../../projections/sales-rep-assignment"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListSalesRepsQuery>,
  res: MedusaResponse<{
    companies: AdminCompanyResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  const { skip = 0, take = 20, order } = req.queryConfig.pagination

  // Secret API keys aren't users, so they have no assignments.
  if (req.auth_context.actor_type !== "user") {
    res.status(200).json({ companies: [], count: 0, limit: take, offset: skip })
    return
  }

  const { companies, count } = await listSalesRepCompanies(
    req.scope,
    req.auth_context.actor_id,
    { skip, take, order }
  )

  res.status(200).json({ companies, count, limit: take, offset: skip })
}
