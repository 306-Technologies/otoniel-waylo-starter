import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AutomationEvent } from "@waylo-commerce/types"
import { AUTOMATION_EVENTS } from "../../../../automation/events"

export async function GET(_req: AuthenticatedMedusaRequest, res: MedusaResponse<{ events: AutomationEvent[] }>) {
  res.status(200).json({
    events: AUTOMATION_EVENTS.map(({ name, label, group, fields }) => ({ name, label, group, fields })),
  })
}
