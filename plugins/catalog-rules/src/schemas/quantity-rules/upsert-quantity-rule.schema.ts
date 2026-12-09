import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

export const AdminUpsertQuantityRuleSchema = z
  .strictObject({
    sold_by: z.enum(["unit", "case"]),
    min_quantity: z.number().int().min(1).max(100000),
    increment: z.number().int().min(1).max(10000),
  })
  .refine((rule) => rule.min_quantity % rule.increment === 0, {
    path: ["min_quantity"],
    message: "min_quantity must be a multiple of increment",
  }) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpsertQuantityRule"]>

export type AdminUpsertQuantityRule = z.infer<typeof AdminUpsertQuantityRuleSchema>
