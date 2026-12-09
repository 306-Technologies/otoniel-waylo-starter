import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"
import { updateB2BSettingsWorkflow } from "@waylo-commerce/b2b-settings/workflows"
import type { AdminApiComponents } from "@waylo-commerce/types"
import type { AdminUpdateMcpSettings } from "../../../../schemas/mcp-settings"

type McpSettings = AdminApiComponents["schemas"]["McpSettings"]

async function readSettings(req: AuthenticatedMedusaRequest): Promise<McpSettings> {
  const settings = await getB2BSettings(req.scope)
  return {
    allow_writes: settings["mcp.allow_writes"],
    store_publishable_key: settings["mcp.store_publishable_key"],
  }
}

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ settings: McpSettings }>
) {
  res.status(200).json({ settings: await readSettings(req) })
}

// Super Admins only: the access-control guard refuses writes in the
// settings_mcp area for everyone else, secret API keys included.
export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateMcpSettings>,
  res: MedusaResponse<{ settings: McpSettings }>
) {
  await updateB2BSettingsWorkflow(req.scope).run({
    input: {
      settings: {
        "mcp.allow_writes": req.validatedBody.settings.allow_writes,
        ...(req.validatedBody.settings.store_publishable_key === undefined
          ? {}
          : { "mcp.store_publishable_key": req.validatedBody.settings.store_publishable_key }),
      },
      actor_id: req.auth_context.actor_id,
    },
  })

  res.status(200).json({ settings: await readSettings(req) })
}
