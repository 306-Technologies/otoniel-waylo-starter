import { model } from "@medusajs/framework/utils"

// The rule every variant of a product follows unless it has its own
// quantity_rule. Same fields and meaning as quantity_rule.
const ProductQuantityRule = model
  .define("product_quantity_rule", {
    id: model.id({ prefix: "pqtyrule" }).primaryKey(),
    product_id: model.text(),
    sold_by: model.enum(["unit", "case"]).default("unit"),
    min_quantity: model.number(),
    // The case size when sold by the case.
    increment: model.number(),
  })
  .indexes([{ on: ["product_id"], unique: true, where: "deleted_at IS NULL" }])

export default ProductQuantityRule
