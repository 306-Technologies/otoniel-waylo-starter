import { z } from "@medusajs/framework/zod"

export const StoreListPriceTiersQuerySchema = z.object({
  region_id: z.string().min(1).max(100),
})

export type StoreListPriceTiersQuery = z.infer<typeof StoreListPriceTiersQuerySchema>
