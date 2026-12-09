import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Automation, AutomationSecret } from "@waylo-commerce/types"
import type { UpdateAutomation } from "../../../../schemas/automation"
import { deleteAutomationWorkflow } from "../../../../workflows/delete-automation"
import { updateAutomationWorkflow } from "../../../../workflows/update-automation"
import { retrieveAutomation } from "../../../projections/automation"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ automation: Automation }>) {
  res.status(200).json({ automation: await retrieveAutomation(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateAutomation>,
  res: MedusaResponse<{ automation: Automation; secrets: AutomationSecret[] }>
) {
  const { result } = await updateAutomationWorkflow(req.scope).run({
    input: { ...req.validatedBody, id: req.params.id },
  })
  res.status(200).json({
    automation: await retrieveAutomation(req.scope, req.params.id),
    secrets: result.secrets,
  })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "automation"; deleted: true }>
) {
  await deleteAutomationWorkflow(req.scope).run({ input: { id: req.params.id } })
  res.status(200).json({ id: req.params.id, object: "automation", deleted: true })
}
