import { z } from "@medusajs/framework/zod"

export const RemoveImportProductsSchema = z.object({ ids: z.array(z.string().min(1)).min(1).max(1000) })

export type RemoveImportProducts = z.infer<typeof RemoveImportProductsSchema>
