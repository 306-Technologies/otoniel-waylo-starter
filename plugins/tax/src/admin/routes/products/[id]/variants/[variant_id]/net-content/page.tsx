import { useParams } from "react-router-dom"
import { NetContentModal } from "../../../../../../features/net-content/components/net-content-modal"

const NetContentPage = () => {
  const { id = "", variant_id = "" } = useParams()
  return <NetContentModal productId={id} variantId={variant_id} />
}

export const handle = {
  breadcrumb: () => "Net content",
}

export default NetContentPage
