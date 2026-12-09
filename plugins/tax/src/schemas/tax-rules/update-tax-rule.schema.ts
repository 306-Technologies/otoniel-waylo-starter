import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { checkMethodFields, TaxRuleFieldsShape } from "./tax-rule-fields.schema"

// Replaces the rule's fields, as the spec's AdminTaxRuleFields describes.
export const AdminUpdateTaxRuleSchema = z
  .strictObject(TaxRuleFieldsShape)
  .superRefine(checkMethodFields) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminTaxRuleFields"]>

export type AdminUpdateTaxRule = z.infer<typeof AdminUpdateTaxRuleSchema>
