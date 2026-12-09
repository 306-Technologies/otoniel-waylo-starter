import { z } from "@medusajs/framework/zod"

export const MAX_LOOKUP_ROWS = 500

// Quantities are checked per row, so a bad one is reported instead of failing the request.
export const LookupSkusSchema = z.strictObject({
  cart_id: z.string().min(1),
  items: z
    .array(z.strictObject({ sku: z.string().max(255), quantity: z.number() }))
    .min(1)
    .max(MAX_LOOKUP_ROWS),
})

export type LookupSkus = z.infer<typeof LookupSkusSchema>
