import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AutomationDelivery } from "@waylo-commerce/types"
import { deliverAutomationDeliveryWorkflow } from "../../../../../workflows/deliver-automation-delivery"
import { testAutomationWorkflow } from "../../../../../workflows/test-automation"
import { listAutomationDeliveries } from "../../../../projections/automation-delivery"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ deliveries: AutomationDelivery[] }>
) {
  const { result: ids } = await testAutomationWorkflow(req.scope).run({
    input: { automation_id: req.params.id },
  })
  for (const id of ids) {
    await deliverAutomationDeliveryWorkflow(req.scope).run({ input: { delivery_id: id } })
  }
  const { deliveries } = await listAutomationDeliveries(
    req.scope,
    { automation_id: req.params.id, id: ids },
    { skip: 0, take: ids.length }
  )
  res.status(200).json({ deliveries })
}
