import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { logItemFailure, runSyncBatch, withSourceLock } from "../../../../data-sync/run-batch"
import type { SyncBatchResult } from "../../../../data-sync/types"
import type { SyncProductsBody } from "../../../../schemas/data-sync"
import { syncProductWorkflow } from "../../../../workflows"

type SyncedVariants = { variants: { source_id: string; id: string }[] }

export async function POST(req: AuthenticatedMedusaRequest<SyncProductsBody>, res: MedusaResponse<SyncBatchResult<SyncedVariants>>) {
  const { source_system, items } = req.validatedBody
  const { results, summary } = await runSyncBatch(
    items,
    (item) =>
      withSourceLock(req.scope, "product", source_system, item.source_id, async () =>
        (await syncProductWorkflow(req.scope).run({ input: { source_system, item } })).result,
      ),
    logItemFailure(req.scope, "products", source_system),
  )
  res.status(200).json({ source_system, results, summary })
}
