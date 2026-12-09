import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { logItemFailure, runSyncBatch } from "../../../../data-sync/run-batch"
import type { SyncBatchResult } from "../../../../data-sync/types"
import type { SyncInventoryLevelsBody } from "../../../../schemas/data-sync"
import { syncInventoryLevelWorkflow } from "../../../../workflows"

export async function POST(req: AuthenticatedMedusaRequest<SyncInventoryLevelsBody>, res: MedusaResponse<SyncBatchResult>) {
  const { source_system, items } = req.validatedBody
  const { results, summary } = await runSyncBatch(
    items,
    async (item) => (await syncInventoryLevelWorkflow(req.scope).run({ input: { source_system, item } })).result,
    logItemFailure(req.scope, "inventory-levels", source_system),
  )
  res.status(200).json({ source_system, results, summary })
}
