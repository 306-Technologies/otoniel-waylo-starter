import type { IApiKeyModuleService, MedusaContainer } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { getB2BSettings } from "@waylo-commerce/b2b-settings/settings"

export async function findDefaultPublishableKey(
  container: MedusaContainer
): Promise<string | undefined> {
  const apiKeys = container.resolve<IApiKeyModuleService>(Modules.API_KEY)
  const [key] = await apiKeys.listApiKeys(
    {
      type: "publishable",
      $or: [{ revoked_at: { $eq: null } }, { revoked_at: { $gt: new Date() } }],
    },
    { select: ["token"], order: { created_at: "ASC" }, take: 1 }
  )

  return key?.token
}

// The mcp.store_publishable_key setting picks the sales channel MCP store
// calls see; without it, the oldest active key.
export async function findStorePublishableKey(
  container: MedusaContainer
): Promise<string | undefined> {
  const settings = await getB2BSettings(container)
  return settings["mcp.store_publishable_key"] ?? (await findDefaultPublishableKey(container))
}
