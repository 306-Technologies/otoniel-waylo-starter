import { useParams } from "react-router-dom"
import { VariantQuantityRuleModal } from "../../../../../../features/quantity-rules/components/quantity-rule-modal"

const QuantityRulePage = () => {
  const { id = "", variant_id = "" } = useParams()
  return <VariantQuantityRuleModal productId={id} variantId={variant_id} />
}

export const handle = {
  breadcrumb: () => "Quantity rules",
}

export default QuantityRulePage
