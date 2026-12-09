import { useParams, useSearchParams } from "react-router-dom"
import { PriceTiersModal } from "../../../../../../features/price-tiers/components/price-tiers-modal"

const PriceTiersPage = () => {
  const { id = "", variant_id = "" } = useParams()
  const [searchParams] = useSearchParams()
  return (
    <PriceTiersModal
      productId={id}
      variantId={variant_id}
      selection={{
        price_list_id: searchParams.get("price_list_id") ?? "",
        currency_code: searchParams.get("currency_code") ?? "",
      }}
    />
  )
}

export const handle = {
  breadcrumb: () => "Price tiers",
}

export default PriceTiersPage
