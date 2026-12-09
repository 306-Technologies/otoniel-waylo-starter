import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { OptionDrawer } from "../../../../../../features/product-attributes/components/option-drawer"
import { useProductAttribute } from "../../../../../../features/product-attributes/queries"

const EditProductAttributeOptionPage = () => {
  const { id = "", option_id = "" } = useParams()
  const { data, error } = useProductAttribute(id)

  if (error) {
    throw error
  }

  const option = data?.product_attribute.options.find((candidate) => candidate.id === option_id)

  return (
    <RouteDrawer>{data && option && <OptionDrawer attribute={data.product_attribute} option={option} />}</RouteDrawer>
  )
}

export default EditProductAttributeOptionPage
