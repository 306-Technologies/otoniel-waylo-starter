import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AutomationDelivery } from "@waylo-commerce/types"
import type { ListAutomationDeliveriesQuery } from "../../../../../schemas/automation"
import { retrieveAutomation } from "../../../../projections/automation"
import { listAutomationDeliveries } from "../../../../projections/automation-delivery"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListAutomationDeliveriesQuery>,
  res: MedusaResponse<{ deliveries: AutomationDelivery[]; count: number; limit: number; offset: number }>
) {
  await retrieveAutomation(req.scope, req.params.id)
  const { skip = 0, take } = req.queryConfig.pagination
  const status = req.validatedQuery.status
  const { deliveries, count } = await listAutomationDeliveries(
    req.scope,
    { automation_id: req.params.id, status: status === undefined ? undefined : [status].flat() },
    { skip, take }
  )
  res.status(200).json({ deliveries, count, limit: take ?? deliveries.length, offset: skip })
}
