import { model } from "@medusajs/framework/utils"
import ProductAttribute from "./product-attribute"

const ProductAttributeValue = model
  .define("product_attribute_value", {
    id: model.id({ prefix: "pattrval" }).primaryKey(),
    product_id: model.text(),
    text_value: model.text().nullable(),
    number_value: model.bigNumber().nullable(),
    boolean_value: model.boolean().nullable(),
    option_ids: model.array().nullable(),
    attribute: model.belongsTo(() => ProductAttribute, { mappedBy: "values" }),
  })
  .indexes([
    { on: ["product_id", "attribute_id"], unique: true, where: "deleted_at IS NULL" },
    { on: ["product_id"], where: "deleted_at IS NULL" },
  ])

export default ProductAttributeValue
