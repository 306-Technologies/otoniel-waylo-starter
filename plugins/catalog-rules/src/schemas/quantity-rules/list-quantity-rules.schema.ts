import { z } from "@medusajs/framework/zod"

// A single `variant_id` arrives as a string, repeated ones as an array.
export const StoreListQuantityRulesQuerySchema = z.object({
  variant_id: z.preprocess(
    (value) => (typeof value === "string" ? [value] : value),
    z.array(z.string().min(1).max(100)).min(1).max(100)
  ),
})

export type StoreListQuantityRulesQuery = z.infer<typeof StoreListQuantityRulesQuerySchema>
