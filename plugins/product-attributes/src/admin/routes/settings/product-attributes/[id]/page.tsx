import { LayoutComposer } from "@medusajs/dashboard/components"
import { Container, Text } from "@medusajs/ui"
import { type LoaderFunctionArgs, Outlet, useParams } from "react-router-dom"
import { productAttributesApi } from "../../../../features/product-attributes/api"
import { AttributeGeneralSection } from "../../../../features/product-attributes/components/attribute-general-section"
import { AttributeOptionsSection } from "../../../../features/product-attributes/components/attribute-options-section"
import { useProductAttribute } from "../../../../features/product-attributes/queries"
import { isChoiceType, type ProductAttributeResponse } from "../../../../features/product-attributes/types"

export const loader = async ({ params }: LoaderFunctionArgs): Promise<ProductAttributeResponse> => {
  if (!params.id) {
    throw new Error("Product attribute ID is missing")
  }
  return productAttributesApi.retrieve(params.id)
}

export const handle = {
  breadcrumb: ({ data }: { data?: ProductAttributeResponse }) => data?.product_attribute.label,
}

const ProductAttributePage = () => {
  const { id = "" } = useParams()
  const { data, isLoading, isError } = useProductAttribute(id)

  if (isLoading) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-subtle">
          Loading…
        </Text>
      </Container>
    )
  }

  if (isError || !data) {
    return (
      <Container className="px-6 py-4">
        <Text size="small" className="text-ui-fg-error">
          Couldn't load product attribute.
        </Text>
      </Container>
    )
  }

  const attribute = data.product_attribute

  return (
    <>
      <LayoutComposer
        widgetsZonePrefix="product_attribute.details"
        preferredLayoutId="core:single-column"
        data={attribute}
        sections={{
          main: (
            <>
              <LayoutComposer.Entry id="ProductAttributeGeneralSection">
                <AttributeGeneralSection attribute={attribute} />
              </LayoutComposer.Entry>
              {isChoiceType(attribute.type) && (
                <LayoutComposer.Entry id="ProductAttributeOptionsSection">
                  <AttributeOptionsSection attribute={attribute} />
                </LayoutComposer.Entry>
              )}
            </>
          ),
        }}
      />
      <Outlet />
    </>
  )
}

export default ProductAttributePage
