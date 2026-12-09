import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminTaxRegion, DetailWidgetProps } from "@medusajs/framework/types"
import { TaxRulesSection } from "../features/tax-rules/components/tax-rules-section"

const TaxRegionTaxRulesWidget = ({ data }: DetailWidgetProps<AdminTaxRegion>) => (
  <TaxRulesSection taxRegionId={data.id} variant="widget" />
)

export const config = defineWidgetConfig({
  zone: "tax.details.after",
})

export default TaxRegionTaxRulesWidget
