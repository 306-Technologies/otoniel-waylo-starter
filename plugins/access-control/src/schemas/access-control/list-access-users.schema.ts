import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const ListAccessUsersQuerySchema = createFindParams({ limit: 50 })

export type ListAccessUsersQuery = z.infer<typeof ListAccessUsersQuerySchema>
