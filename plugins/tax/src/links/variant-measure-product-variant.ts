import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import TaxRuleModule from "../modules/tax-rule"

// Read-only: stored as variant_measure.variant_id, so no link table. It resolves
// from the variant measure side only.
export default defineLink(
  {
    linkable: TaxRuleModule.linkable.variantMeasure,
    field: "variant_id",
  },
  ProductModule.linkable.productVariant,
  { readOnly: true },
)
