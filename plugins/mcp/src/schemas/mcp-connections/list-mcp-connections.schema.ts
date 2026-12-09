import { createFindParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const ListMcpConnectionsQuerySchema = createFindParams({ limit: 20 })

export type ListMcpConnectionsQuery = z.infer<typeof ListMcpConnectionsQuerySchema>
