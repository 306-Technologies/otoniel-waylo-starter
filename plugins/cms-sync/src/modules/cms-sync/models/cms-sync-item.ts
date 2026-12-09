import { model } from "@medusajs/framework/utils"
import { ENTITY_NAMES } from "../../../cms-sync/entities/types"

// One row per synced record (ADR 0019): a new event for the same record resets it to pending,
// so the newest event wins and a record is never queued twice. `requested_at` is when that
// happened; a send that started before it doesn't mark the item synced.
const CmsSyncItem = model
  .define("cms_sync_item", {
    id: model.id({ prefix: "cmssync" }).primaryKey(),
    entity: model.enum([...ENTITY_NAMES]),
    medusa_id: model.text(),
    status: model
      .enum(["pending", "retrying", "synced", "failed"])
      .default("pending"),
    attempts: model.number().default(0),
    requested_at: model.dateTime(),
    next_attempt_at: model.dateTime().nullable(),
    last_attempt_at: model.dateTime().nullable(),
    last_error: model.text().nullable(),
  })
  .indexes([
    { on: ["entity", "medusa_id"], unique: true, where: "deleted_at IS NULL" },
    { on: ["status", "next_attempt_at"], where: "deleted_at IS NULL" },
  ])

export default CmsSyncItem
