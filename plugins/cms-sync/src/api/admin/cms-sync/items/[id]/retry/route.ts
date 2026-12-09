import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import type { CmsSyncItem } from "@waylo-commerce/types"
import { retryCmsSyncItemWorkflow } from "../../../../../../workflows/retry-cms-sync-item"
import { sendCmsSyncItemWorkflow } from "../../../../../../workflows/send-cms-sync-item"
import { retrieveCmsSyncItem } from "../../../../../projections/cms-sync"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ item: CmsSyncItem }>,
) {
  const id = req.params.id
  await retryCmsSyncItemWorkflow(req.scope).run({ input: { id } })
  // The item is queued now. If the send can't run (another send holds the record's lock), the
  // job sends it, so the route still answers with the queued item.
  try {
    await sendCmsSyncItemWorkflow(req.scope).run({ input: { item_id: id } })
  } catch (error) {
    req.scope
      .resolve(ContainerRegistrationKeys.LOGGER)
      .warn(
        `[cms-sync:retry] Item ${id} left for the job: ${error instanceof Error ? error.message : String(error)}`,
      )
  }
  res.status(200).json({ item: await retrieveCmsSyncItem(req.scope, id) })
}
