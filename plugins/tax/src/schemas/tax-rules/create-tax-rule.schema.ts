import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { checkMethodFields, TaxRuleFieldsShape } from "./tax-rule-fields.schema"

export const AdminCreateTaxRuleSchema = z
  .strictObject({
    tax_region_id: z.string().min(1).max(100),
    ...TaxRuleFieldsShape,
  })
  .superRefine(checkMethodFields) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminCreateTaxRule"]>

export type AdminCreateTaxRule = z.infer<typeof AdminCreateTaxRuleSchema>
