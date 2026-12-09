import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import { z } from "@medusajs/framework/zod"

const STATUS = z.enum(["pending", "retrying", "delivered", "failed"])

export const ListAutomationDeliveriesQuerySchema = createFindParams({ limit: 20 }).extend({
  status: z.union([STATUS, z.array(STATUS)]).optional(),
})

export type ListAutomationDeliveriesQuery = z.infer<typeof ListAutomationDeliveriesQuerySchema>
