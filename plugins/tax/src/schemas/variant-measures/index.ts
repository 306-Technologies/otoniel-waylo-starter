import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

const measure = z.number().gt(0).max(100000000).nullable().optional()

export const AdminUpsertVariantMeasureSchema = z
  .strictObject({ net_weight: measure, net_volume: measure })
  .refine((body) => (body.net_weight ?? null) !== null || (body.net_volume ?? null) !== null, {
    message: "Send a net_weight, a net_volume or both",
  }) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminUpsertVariantMeasure"]>

export type AdminUpsertVariantMeasure = z.infer<typeof AdminUpsertVariantMeasureSchema>

export const AdminListTaxRuleProductsQuerySchema = z.object({
  measure: z.enum(["weight", "volume"]),
  q: z.string().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
})

export type AdminListTaxRuleProductsQuery = z.infer<typeof AdminListTaxRuleProductsQuerySchema>
