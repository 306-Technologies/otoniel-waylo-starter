import { useParams } from "react-router-dom"
import { ProductQuantityRuleModal } from "../../../../features/quantity-rules/components/quantity-rule-modal"

const ProductQuantityRulePage = () => {
  const { id = "" } = useParams()
  return <ProductQuantityRuleModal productId={id} />
}

export const handle = {
  breadcrumb: () => "Quantity rules",
}

export default ProductQuantityRulePage
