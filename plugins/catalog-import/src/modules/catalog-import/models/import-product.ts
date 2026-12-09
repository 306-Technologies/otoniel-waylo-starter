import { model } from "@medusajs/framework/utils"
import type { SourceProduct } from "../../../import/types"
import Import from "./import"

const ImportProduct = model
  .define("import_product", {
    id: model.id({ prefix: "impp" }).primaryKey(),
    position: model.number(),
    rows: model.json<number[]>(),
    handle: model.text().nullable(),
    title: model.text().nullable(),
    skus: model.json<string[]>(),
    variant_count: model.number(),
    // JSON so prices keep their decimals exactly.
    price_range: model.json<{ min: number; max: number }>().nullable(),
    image_count: model.number(),
    categories: model.json<string[][]>(),
    action: model.enum(["create", "update", "skip", "error"]),
    outcome: model.enum(["pending", "created", "updated", "skipped", "failed"]).default("pending"),
    reason: model.text().nullable(),
    product_id: model.text().nullable(),
    warnings: model.json<string[]>(),
    data: model.json<SourceProduct>().nullable(),
    import: model.belongsTo(() => Import, { mappedBy: "products" }),
  })
  .indexes([{ on: ["import_id", "position"] }, { on: ["import_id", "outcome"] }])

export default ImportProduct
