import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { CompanySettingsOverrideSchema } from "./settings-override.schema"

export const AdminCreateCompanySchema = z.strictObject({
  name: z.string().trim().min(1),
  email: z.email(),
  phone: z.string().nullish(),
  tax_id: z.string().nullish(),
  currency_code: z.string().length(3).toLowerCase().optional(),
  status: z.enum(["pending", "active"]).default("active"),
  settings_override: CompanySettingsOverrideSchema.nullish(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminCreateCompany"]>

export type AdminCreateCompany = z.infer<typeof AdminCreateCompanySchema>
