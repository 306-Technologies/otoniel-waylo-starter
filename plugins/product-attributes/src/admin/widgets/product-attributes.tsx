import { defineWidgetConfig } from "@medusajs/admin-sdk"
import { ActionMenu, NoRecords, SectionRow } from "@medusajs/dashboard/components"
import type { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types"
import { PencilSquare } from "@medusajs/icons"
import { Container, Heading, Text } from "@medusajs/ui"
import {
  ALL_ATTRIBUTES_QUERY,
  useProductAttributes,
  useProductAttributeValues,
} from "../features/product-attributes/queries"
import { describeValue } from "../features/product-attributes/values-form"

const ProductAttributesWidget = ({ data }: DetailWidgetProps<AdminProduct>) => {
  const attributes = useProductAttributes(ALL_ATTRIBUTES_QUERY)
  const values = useProductAttributeValues(data.id)
  const byAttribute = new Map(
    (values.data?.product_attribute_values ?? []).map((value) => [value.attribute_id, value.value])
  )
  const rows = (attributes.data?.product_attributes ?? []).flatMap((attribute) => {
    const value = byAttribute.get(attribute.id)
    return value === undefined ? [] : [{ attribute, value }]
  })
  const hasAttributes = (attributes.data?.product_attributes.length ?? 0) > 0

  return (
    <Container className="divide-y p-0">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Attributes</Heading>
        {hasAttributes && (
          <ActionMenu
            groups={[{ actions: [{ icon: <PencilSquare />, label: "Edit", to: `/products/${data.id}/attributes` }] }]}
          />
        )}
      </div>
      {attributes.isPending || values.isPending ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            Loading…
          </Text>
        </div>
      ) : attributes.isError || values.isError ? (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-error">
            Couldn't load attributes.
          </Text>
        </div>
      ) : rows.length ? (
        rows.map(({ attribute, value }) => (
          <SectionRow key={attribute.id} title={attribute.label} value={describeValue(attribute, value)} />
        ))
      ) : (
        <NoRecords title="No attributes" message="There are no attributes to display." />
      )}
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.after",
})

export default ProductAttributesWidget
