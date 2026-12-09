import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AutomationSecret } from "@waylo-commerce/types"
import { rotateAutomationSecretWorkflow } from "../../../../../../../workflows/rotate-automation-secret"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ secret: AutomationSecret }>) {
  const { result } = await rotateAutomationSecretWorkflow(req.scope).run({
    input: { automation_id: req.params.id, action_id: req.params.action_id },
  })
  res.status(200).json({ secret: result })
}
