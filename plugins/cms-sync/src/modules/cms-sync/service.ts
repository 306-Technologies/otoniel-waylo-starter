import type { SqlEntityManager } from "@medusajs/framework/mikro-orm/knex"
import type { Context } from "@medusajs/framework/types"
import {
  InjectManager,
  MedusaContext,
  MedusaError,
  MedusaService,
} from "@medusajs/framework/utils"
import CmsSyncItem from "./models/cms-sync-item"
import CmsSyncRun from "./models/cms-sync-run"

export type ItemAttemptUpdate = {
  status?: "pending" | "retrying" | "synced" | "failed"
  attempts?: number
  last_attempt_at: Date
  next_attempt_at?: Date | null
  last_error?: string | null
}

class CmsSyncModuleService extends MedusaService({ CmsSyncItem, CmsSyncRun }) {
  /**
   * Updates an item only while its `requested_at` is still `requestedAt`, in one statement, so a
   * change recorded during a send is never overwritten (ADR 0019). True when the row changed.
   */
  @InjectManager()
  async updateItemIfUnchanged(
    id: string,
    requestedAt: Date,
    data: ItemAttemptUpdate,
    @MedusaContext() sharedContext: Context<SqlEntityManager> = {},
  ): Promise<boolean> {
    const knex = sharedContext.manager?.getKnex()
    if (!knex) {
      throw new MedusaError(
        MedusaError.Types.UNEXPECTED_STATE,
        "No database connection for the CMS sync module",
      )
    }
    const updated = await knex("cms_sync_item")
      .where({ id, requested_at: requestedAt })
      .whereNull("deleted_at")
      .update({ ...data, updated_at: knex.fn.now() })
    return updated > 0
  }
}

export default CmsSyncModuleService
