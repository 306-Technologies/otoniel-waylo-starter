import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { OptionDrawer } from "../../../../../features/product-attributes/components/option-drawer"
import { useProductAttribute } from "../../../../../features/product-attributes/queries"

const AddProductAttributeOptionPage = () => {
  const { id = "" } = useParams()
  const { data, error } = useProductAttribute(id)

  if (error) {
    throw error
  }

  return <RouteDrawer>{data && <OptionDrawer attribute={data.product_attribute} />}</RouteDrawer>
}

export default AddProductAttributeOptionPage
