import { model } from "@medusajs/framework/utils"

const TaxRule = model
  .define("tax_rule", {
    id: model.id({ prefix: "taxrule" }).primaryKey(),
    tax_region_id: model.text(),
    name: model.text(),
    // Copied to every tax line, which needs one.
    code: model.text(),
    method: model.enum(["percentage", "flat", "per_unit", "volume", "per_measure"]),
    // Percentage methods only.
    rate: model.bigNumber().nullable(),
    // Flat, per-unit and per-measure methods, in `currency_code`.
    amount: model.bigNumber().nullable(),
    currency_code: model.text().nullable(),
    // Volume method: `{ tiers: [{ min_quantity, amount }] }` (json columns hold objects).
    volume_tiers: model.json().nullable(),
    // Per-measure method: `amount` per `measure_quantity` grams or millilitres of the variant's net content.
    measure: model.enum(["weight", "volume"]).nullable(),
    measure_quantity: model.number().nullable(),
    applies_to: model.json().nullable(),
    priority: model.number().default(0),
  })
  .indexes([{ on: ["tax_region_id"], where: "deleted_at IS NULL" }])

export default TaxRule
