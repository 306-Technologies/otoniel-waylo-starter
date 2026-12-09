import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const ListSalesRepsQuerySchema = createFindParams({
  limit: 20,
  order: "created_at",
})

export type ListSalesRepsQuery = z.infer<typeof ListSalesRepsQuerySchema>
