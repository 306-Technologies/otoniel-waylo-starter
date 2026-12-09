import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Automation, AutomationSecret } from "@waylo-commerce/types"
import type { CreateAutomation, ListAutomationsQuery } from "../../../schemas/automation"
import { createAutomationWorkflow } from "../../../workflows/create-automation"
import { listAutomations, retrieveAutomation } from "../../projections/automation"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListAutomationsQuery>,
  res: MedusaResponse<{ automations: Automation[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { automations, count } = await listAutomations(req.scope, {}, { skip, take, order })
  res.status(200).json({ automations, count, limit: take ?? automations.length, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<CreateAutomation>,
  res: MedusaResponse<{ automation: Automation; secrets: AutomationSecret[] }>
) {
  const { result } = await createAutomationWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(201).json({
    automation: await retrieveAutomation(req.scope, result.id),
    secrets: result.secrets,
  })
}
