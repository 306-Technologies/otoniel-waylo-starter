import { model } from "@medusajs/framework/utils"

const QuantityRule = model
  .define("quantity_rule", {
    id: model.id({ prefix: "qtyrule" }).primaryKey(),
    variant_id: model.text(),
    sold_by: model.enum(["unit", "case"]).default("unit"),
    min_quantity: model.number(),
    // The case size when sold by the case.
    increment: model.number(),
  })
  .indexes([{ on: ["variant_id"], unique: true, where: "deleted_at IS NULL" }])

export default QuantityRule
