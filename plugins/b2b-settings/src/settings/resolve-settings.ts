import { MedusaError } from "@medusajs/framework/utils"
import type { B2BSettings } from "@waylo-commerce/types"
import { B2B_SETTING_DEFAULTS } from "./defaults"
import { B2BSettingsOverridesSchema } from "./overrides-schema"

export type StoredB2BSetting = {
  key: string
  value: unknown
}

export function resolveB2BSettings(rows: StoredB2BSetting[]): B2BSettings {
  const parsed = B2BSettingsOverridesSchema.safeParse(
    Object.fromEntries(rows.map((row) => [row.key, row.value]))
  )

  if (!parsed.success) {
    throw new MedusaError(
      MedusaError.Types.UNEXPECTED_STATE,
      `Stored B2B settings are invalid: ${parsed.error.message}`
    )
  }

  return { ...B2B_SETTING_DEFAULTS, ...parsed.data }
}
