import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const ListAccessRolesQuerySchema = createFindParams({ limit: 100 })

export type ListAccessRolesQuery = z.infer<typeof ListAccessRolesQuerySchema>
