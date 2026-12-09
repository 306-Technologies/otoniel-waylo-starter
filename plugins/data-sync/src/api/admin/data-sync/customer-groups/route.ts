import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { logItemFailure, runSyncBatch, withSourceLock } from "../../../../data-sync/run-batch"
import type { SyncBatchResult } from "../../../../data-sync/types"
import type { SyncCustomerGroupsBody } from "../../../../schemas/data-sync"
import { syncCustomerGroupWorkflow } from "../../../../workflows"

export async function POST(req: AuthenticatedMedusaRequest<SyncCustomerGroupsBody>, res: MedusaResponse<SyncBatchResult>) {
  const { source_system, items } = req.validatedBody
  const { results, summary } = await runSyncBatch(
    items,
    (item) =>
      withSourceLock(req.scope, "customer_group", source_system, item.source_id, async () =>
        (await syncCustomerGroupWorkflow(req.scope).run({ input: { source_system, item } })).result,
      ),
    logItemFailure(req.scope, "customer-groups", source_system),
  )
  res.status(200).json({ source_system, results, summary })
}
