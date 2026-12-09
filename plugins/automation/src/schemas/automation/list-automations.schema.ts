import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const ListAutomationsQuerySchema = createFindParams({ limit: 20 })

export type ListAutomationsQuery = z.infer<typeof ListAutomationsQuerySchema>
