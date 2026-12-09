import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { MedusaError } from "@medusajs/framework/utils"
import type { AutomationDelivery } from "@waylo-commerce/types"
import { deliverAutomationDeliveryWorkflow } from "../../../../../../../workflows/deliver-automation-delivery"
import { retryAutomationDeliveryWorkflow } from "../../../../../../../workflows/retry-automation-delivery"
import { listAutomationDeliveries } from "../../../../../../projections/automation-delivery"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ delivery: AutomationDelivery }>) {
  const input = { automation_id: req.params.id, delivery_id: req.params.delivery_id }
  await retryAutomationDeliveryWorkflow(req.scope).run({ input })
  await deliverAutomationDeliveryWorkflow(req.scope).run({ input: { delivery_id: input.delivery_id } })

  const {
    deliveries: [delivery],
  } = await listAutomationDeliveries(
    req.scope,
    { automation_id: input.automation_id, id: [input.delivery_id] },
    { skip: 0, take: 1 }
  )
  if (!delivery) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Delivery with id ${input.delivery_id} was not found`)
  }
  res.status(200).json({ delivery })
}
