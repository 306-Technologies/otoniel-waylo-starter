import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

const quantity = z.number().int().min(1).max(1000000)

export const AdminSetPriceTiersSchema = z.strictObject({
  price_list_id: z.string().min(1).max(100),
  currency_code: z
    .string()
    .length(3)
    .transform((code) => code.toLowerCase()),
  tiers: z
    .array(
      z.strictObject({
        min_quantity: quantity,
        max_quantity: quantity.nullish().transform((value) => value ?? null),
        amount: z.number().positive().max(100000000),
      })
    )
    .max(50),
}) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminSetPriceTiers"], unknown>

export type AdminSetPriceTiers = z.infer<typeof AdminSetPriceTiersSchema>
