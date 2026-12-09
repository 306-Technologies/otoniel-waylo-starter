import { model } from "@medusajs/framework/utils"
import ProductAttributeOption from "./product-attribute-option"
import ProductAttributeValue from "./product-attribute-value"

const ProductAttribute = model
  .define("product_attribute", {
    id: model.id({ prefix: "pattr" }).primaryKey(),
    handle: model.text(),
    label: model.text(),
    type: model.enum(["text", "number", "boolean", "select", "multi_select"]),
    unit: model.text().nullable(),
    is_filterable: model.boolean().default(false),
    is_visible: model.boolean().default(true),
    rank: model.number().default(0),
    options: model.hasMany(() => ProductAttributeOption, { mappedBy: "attribute" }),
    values: model.hasMany(() => ProductAttributeValue, { mappedBy: "attribute" }),
  })
  .cascades({ delete: ["options", "values"] })
  .indexes([{ on: ["handle"], unique: true, where: "deleted_at IS NULL" }])

export default ProductAttribute
