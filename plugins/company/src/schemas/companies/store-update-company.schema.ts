import { z } from "@medusajs/framework/zod"
import type { StoreApiComponents } from "@waylo-commerce/types"

// Buyers change contact details only. Currency, status, and settings are
// merchant-only, so they aren't accepted here.
export const StoreUpdateCompanySchema = z
  .strictObject({
    name: z.string().trim().min(1).optional(),
    email: z.email().optional(),
    phone: z.string().nullish(),
    tax_id: z.string().nullish(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "Send at least one field to update",
  }) satisfies z.ZodType<StoreApiComponents["schemas"]["StoreUpdateCompany"]>

export type StoreUpdateCompany = z.infer<typeof StoreUpdateCompanySchema>
