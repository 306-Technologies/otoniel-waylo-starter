import { model } from "@medusajs/framework/utils"
import ProductAttribute from "./product-attribute"

const ProductAttributeOption = model
  .define("product_attribute_option", {
    id: model.id({ prefix: "pattropt" }).primaryKey(),
    value: model.text(),
    rank: model.number().default(0),
    attribute: model.belongsTo(() => ProductAttribute, { mappedBy: "options" }),
  })
  .indexes([{ on: ["attribute_id", "value"], unique: true, where: "deleted_at IS NULL" }])

export default ProductAttributeOption
