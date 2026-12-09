import { defineLink } from "@medusajs/framework/utils"
import ProductModule from "@medusajs/medusa/product"
import ProductAttributeModule from "../modules/product-attribute"

// Read-only: stored as product_attribute_value.product_id. Lets query.graph read
// `product_attribute_values.*` from a product, which the search index does.
export default defineLink(
  {
    linkable: ProductModule.linkable.product,
    field: "id",
    isList: true,
  },
  {
    ...ProductAttributeModule.linkable.productAttributeValue.id,
    primaryKey: "product_id",
  },
  { readOnly: true }
)
