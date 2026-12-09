import { RouteFocusModal } from "@medusajs/dashboard/components"
import { Text } from "@medusajs/ui"
import { useParams } from "react-router-dom"
import { ProductValuesForm } from "../../../../features/product-attributes/components/product-values-form"
import {
  ALL_ATTRIBUTES_QUERY,
  useProductAttributes,
  useProductAttributeValues,
} from "../../../../features/product-attributes/queries"

const ProductAttributeValuesPage = () => {
  const { id = "" } = useParams()
  const attributes = useProductAttributes(ALL_ATTRIBUTES_QUERY)
  const values = useProductAttributeValues(id)

  return (
    <RouteFocusModal prev={`/products/${id}`}>
      {attributes.isError || values.isError ? (
        <RouteFocusModal.Body className="px-6 py-16">
          <Text className="text-ui-fg-error">Couldn't load attributes.</Text>
        </RouteFocusModal.Body>
      ) : attributes.data && values.data ? (
        <ProductValuesForm
          productId={id}
          attributes={attributes.data.product_attributes}
          current={values.data.product_attribute_values}
        />
      ) : null}
    </RouteFocusModal>
  )
}

export const handle = {
  breadcrumb: () => "Attributes",
}

export default ProductAttributeValuesPage
