import { model } from "@medusajs/framework/utils"
import { ENTITY_NAMES } from "../../../cms-sync/entities/types"

// A full sync (docs/specs/content/catalog.md, "Full sync"). The job advances it a page at a time:
// for each entity in registry order, `records` queues every Medusa record (deleted ones included),
// then `sweep` queues CMS documents last written before `started_at` that Medusa doesn't have.
// `cursor` is an offset in `records` and the last Payload id in `sweep`, so a restart resumes.
const CmsSyncRun = model
  .define("cms_sync_run", {
    id: model.id({ prefix: "cmsrun" }).primaryKey(),
    status: model.enum(["running", "completed", "failed"]).default("running"),
    entity: model.enum([...ENTITY_NAMES]),
    phase: model.enum(["records", "sweep"]).default("records"),
    cursor: model.number().default(0),
    queued: model.number().default(0),
    started_at: model.dateTime(),
    finished_at: model.dateTime().nullable(),
    last_error: model.text().nullable(),
  })
  // At most one running full sync, enforced by the database.
  .indexes([
    {
      on: ["status"],
      unique: true,
      where: "status = 'running' AND deleted_at IS NULL",
    },
  ])

export default CmsSyncRun
