import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { TaxRulesReorder } from "../../../../../../features/tax-rules/components/tax-rules-reorder"
import { useTaxRules } from "../../../../../../features/tax-rules/queries"

const ReorderTaxRulesPage = () => {
  const { id = "" } = useParams()
  const rules = useTaxRules(id)

  if (rules.error) {
    throw rules.error
  }

  return <RouteDrawer>{rules.data && <TaxRulesReorder rules={rules.data.tax_rules} />}</RouteDrawer>
}

export default ReorderTaxRulesPage
