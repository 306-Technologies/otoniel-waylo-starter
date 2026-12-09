import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { B2BSettings } from "@waylo-commerce/types"
import type { AdminUpdateB2BSettings } from "../../../schemas/b2b-settings"
import { getB2BSettings } from "../../../settings/get-b2b-settings"
import { updateB2BSettingsWorkflow } from "../../../workflows/update-b2b-settings"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ settings: B2BSettings }>
) {
  res.status(200).json({ settings: await getB2BSettings(req.scope) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateB2BSettings>,
  res: MedusaResponse<{ settings: B2BSettings }>
) {
  await updateB2BSettingsWorkflow(req.scope).run({
    input: { settings: req.validatedBody.settings, actor_id: req.auth_context.actor_id },
  })

  res.status(200).json({ settings: await getB2BSettings(req.scope) })
}
