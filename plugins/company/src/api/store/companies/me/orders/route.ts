import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { ListCompanyOrdersQuery } from "../../../../../schemas/orders"
import { assertCompanyPermission } from "../../../../../membership/assert-company-permission"
import { getRequestMembership } from "../../../../../membership/request-membership"
import {
  listCompanyOrders,
  type CompanyOrderResponse,
} from "../../../../projections/company-order"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListCompanyOrdersQuery>,
  res: MedusaResponse<{
    orders: CompanyOrderResponse[]
    count: number
    limit: number
    offset: number
  }>
) {
  // The route middleware already checked view_company_orders; this narrows the
  // membership to non-null for the company id.
  const membership = assertCompanyPermission(getRequestMembership(req), {
    permission: "view_company_orders",
    requireActiveCompany: false,
  })
  const { skip = 0, take = 20, order } = req.queryConfig.pagination
  const { customer_id, created_after } = req.validatedQuery
  const { orders, count } = await listCompanyOrders(
    req.scope,
    { company_id: membership.company_id, customer_id, created_after },
    { skip, take, order }
  )

  res.status(200).json({ orders, count, limit: take, offset: skip })
}
