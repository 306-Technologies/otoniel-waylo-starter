import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { CompanySettingsOverrideSchema } from "./settings-override.schema"

export const AdminUpdateCompanySchema = z
  .strictObject({
    name: z.string().trim().min(1).optional(),
    email: z.email().optional(),
    phone: z.string().nullish(),
    tax_id: z.string().nullish(),
    currency_code: z.string().length(3).toLowerCase().optional(),
    status: z.enum(["pending", "active", "suspended"]).optional(),
    // `null` clears the overrides.
    settings_override: CompanySettingsOverrideSchema.nullish(),
    metadata: z.record(z.string(), z.unknown()).nullish(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "Send at least one field to update",
  }) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpdateCompany"]>

export type AdminUpdateCompany = z.infer<typeof AdminUpdateCompanySchema>
