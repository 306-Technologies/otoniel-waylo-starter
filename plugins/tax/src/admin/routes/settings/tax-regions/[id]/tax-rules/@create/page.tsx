import { RouteFocusModal } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { TaxRuleCreateForm } from "../../../../../../features/tax-rules/components/tax-rule-create-form"
import { useRuleTargets } from "../../../../../../features/tax-rules/queries"

const CreateTaxRulePage = () => {
  const { id = "" } = useParams()
  const { currenciesReady } = useRuleTargets()

  return <RouteFocusModal>{currenciesReady && <TaxRuleCreateForm taxRegionId={id} />}</RouteFocusModal>
}

export default CreateTaxRulePage
