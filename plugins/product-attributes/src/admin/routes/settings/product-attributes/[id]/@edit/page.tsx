import { RouteDrawer } from "@medusajs/dashboard/components"
import { useParams } from "react-router-dom"
import { AttributeEditDrawer } from "../../../../../features/product-attributes/components/attribute-edit-drawer"
import { useProductAttribute } from "../../../../../features/product-attributes/queries"

const EditProductAttributePage = () => {
  const { id = "" } = useParams()
  const { data, error } = useProductAttribute(id)

  if (error) {
    throw error
  }

  return <RouteDrawer>{data && <AttributeEditDrawer attribute={data.product_attribute} />}</RouteDrawer>
}

export default EditProductAttributePage
