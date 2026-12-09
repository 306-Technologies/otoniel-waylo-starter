import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const AdminUpdateMcpSettingsSchema = z.strictObject({
  settings: z.strictObject({
    allow_writes: z.boolean(),
    store_publishable_key: z.string().regex(/^pk_[A-Za-z0-9]+$/).nullable().optional(),
  }),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpdateMcpSettings"]>

export type AdminUpdateMcpSettings = z.infer<typeof AdminUpdateMcpSettingsSchema>
