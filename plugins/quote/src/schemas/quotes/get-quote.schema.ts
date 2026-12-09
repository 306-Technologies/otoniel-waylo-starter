import { createSelectParams } from "@medusajs/medusa/api/utils/validators"
import type { z } from "@medusajs/framework/zod"

export const GetQuoteQuerySchema = createSelectParams()

export type GetQuoteQuery = z.infer<typeof GetQuoteQuerySchema>
