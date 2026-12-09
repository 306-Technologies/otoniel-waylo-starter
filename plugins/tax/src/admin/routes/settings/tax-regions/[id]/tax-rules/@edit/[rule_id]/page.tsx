import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { TaxRuleDrawer } from "../../../../../../../features/tax-rules/components/tax-rule-drawer"
import { useRuleTargets, useTaxRule } from "../../../../../../../features/tax-rules/queries"

const EditTaxRulePage = () => {
  const { id = "", rule_id = "" } = useParams()
  const { currenciesReady } = useRuleTargets()
  const rule = useTaxRule(rule_id)

  if (rule.error) {
    throw rule.error
  }

  return (
    <RouteDrawer>
      {rule.data && currenciesReady && <TaxRuleDrawer taxRegionId={id} rule={rule.data.tax_rule} />}
    </RouteDrawer>
  )
}

export default EditTaxRulePage
