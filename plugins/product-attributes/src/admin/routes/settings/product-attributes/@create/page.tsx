import { RouteFocusModal } from "@medusajs/dashboard/components"
import { AttributeCreateForm } from "../../../../features/product-attributes/components/attribute-create-form"

const CreateProductAttributePage = () => (
  <RouteFocusModal prev="/settings/product-attributes">
    <AttributeCreateForm />
  </RouteFocusModal>
)

export default CreateProductAttributePage
