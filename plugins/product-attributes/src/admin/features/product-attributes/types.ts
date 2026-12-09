import type { AdminApiComponents } from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type ProductAttribute = Schemas["ProductAttribute"]
export type ProductAttributeOption = Schemas["ProductAttributeOption"]
export type ProductAttributeType = Schemas["ProductAttributeType"]
export type CreateProductAttribute = Schemas["AdminCreateProductAttribute"]
export type UpdateProductAttribute = Schemas["AdminUpdateProductAttribute"]
export type CreateProductAttributeOption = Schemas["AdminCreateProductAttributeOption"]
export type UpdateProductAttributeOption = Schemas["AdminUpdateProductAttributeOption"]
export type ProductAttributeValue = Schemas["AdminProductAttributeValue"]
export type SetProductAttributeValues = Schemas["AdminSetProductAttributeValues"]

export type ListProductAttributesQuery = {
  limit?: number
  offset?: number
  order?: string
  q?: string
}

export type ListProductAttributesResponse = {
  product_attributes: ProductAttribute[]
  count: number
  limit: number
  offset: number
}

export type ProductAttributeResponse = { product_attribute: ProductAttribute }
export type ProductAttributeOptionResponse = { product_attribute_option: ProductAttributeOption }
export type ProductAttributeValuesResponse = { product_attribute_values: ProductAttributeValue[] }

export const ATTRIBUTE_TYPES = ["text", "number", "boolean", "select", "multi_select"] as const satisfies readonly ProductAttributeType[]

export const TYPE_LABELS: Record<ProductAttributeType, string> = {
  text: "Text",
  number: "Number",
  boolean: "Yes / no",
  select: "Single choice",
  multi_select: "Multiple choice",
}

export const isChoiceType = (type: ProductAttributeType): boolean => type === "select" || type === "multi_select"
