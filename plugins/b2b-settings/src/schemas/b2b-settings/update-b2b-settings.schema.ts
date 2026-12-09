import { z } from "@medusajs/framework/zod"
import { B2BSettingsOverridesSchema } from "../../settings/overrides-schema"

// The MCP settings are left out: they are changed only through
// POST /admin/mcp/settings, which is for Super Admins (ADR 0020).
export const AdminUpdateB2BSettingsSchema = z.strictObject({
  settings: B2BSettingsOverridesSchema.omit({
    "mcp.allow_writes": true,
    "mcp.store_publishable_key": true,
  })
    .strict()
    .refine((settings) => Object.keys(settings).length > 0, {
      message: "Send at least one setting",
    }),
})

export type AdminUpdateB2BSettings = z.infer<typeof AdminUpdateB2BSettingsSchema>
