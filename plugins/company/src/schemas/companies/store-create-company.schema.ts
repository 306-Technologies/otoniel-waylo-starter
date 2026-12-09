import { z } from "@medusajs/framework/zod"
import type { StoreApiComponents } from "@waylo-commerce/types"

export const StoreCreateCompanySchema = z.strictObject({
  company: z.strictObject({
    name: z.string().trim().min(1),
    email: z.email(),
    phone: z.string().nullish(),
    tax_id: z.string().nullish(),
    currency_code: z.string().length(3).toLowerCase().optional(),
  }),
  // Required with a registration token, refused for a signed-in customer.
  customer: z
    .strictObject({
      email: z.email(),
      first_name: z.string().nullish(),
      last_name: z.string().nullish(),
      phone: z.string().nullish(),
    })
    .optional(),
}) satisfies z.ZodType<StoreApiComponents["schemas"]["StoreCreateCompany"]>

export type StoreCreateCompany = z.infer<typeof StoreCreateCompanySchema>
