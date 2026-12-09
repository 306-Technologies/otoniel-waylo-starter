import { model } from "@medusajs/framework/utils"

const VariantMeasure = model
  .define("variant_measure", {
    id: model.id({ prefix: "varmeas" }).primaryKey(),
    variant_id: model.text(),
    // Grams.
    net_weight: model.bigNumber().nullable(),
    // Millilitres.
    net_volume: model.bigNumber().nullable(),
  })
  .indexes([{ on: ["variant_id"], unique: true, where: "deleted_at IS NULL" }])

export default VariantMeasure
