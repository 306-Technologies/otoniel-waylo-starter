import { model } from "@medusajs/framework/utils"

const SourceReference = model
  .define("source_reference", {
    id: model.id({ prefix: "srcref" }).primaryKey(),
    entity_type: model.enum(["product", "variant", "customer_group"]),
    source_system: model.text(),
    source_id: model.text(),
    entity_id: model.text(),
    content_hash: model.text(),
    synced_at: model.dateTime(),
  })
  .indexes([
    { on: ["entity_type", "source_system", "source_id"], unique: true, where: "deleted_at IS NULL" },
    { on: ["entity_type", "entity_id"], where: "deleted_at IS NULL" },
  ])

export default SourceReference
