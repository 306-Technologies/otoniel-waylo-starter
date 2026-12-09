import type { MedusaContainer } from "@medusajs/framework/types"
import type { B2BSettings } from "@waylo-commerce/types"
import { B2B_SETTINGS_MODULE } from "../modules/b2b-settings"
import type B2BSettingsModuleService from "../modules/b2b-settings/service"
import { resolveB2BSettings } from "./resolve-settings"

// Every tenant setting with defaults merged. The table holds one row per
// changed key, so reading all of it is cheap and keeps the result typed.
// Public: other plugins read settings through this, not the module service.
export async function getB2BSettings(
  container: MedusaContainer
): Promise<B2BSettings> {
  const service =
    container.resolve<B2BSettingsModuleService>(B2B_SETTINGS_MODULE)
  const rows = await service.listB2BSettings({}, { select: ["key", "value"] })

  return resolveB2BSettings(rows)
}
