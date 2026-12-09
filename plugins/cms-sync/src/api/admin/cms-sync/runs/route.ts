import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { CmsSyncRun } from "@waylo-commerce/types"
import { startCmsSyncRunWorkflow } from "../../../../workflows/start-cms-sync-run"
import { retrieveCmsSyncRun } from "../../../projections/cms-sync"

export async function POST(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ run: CmsSyncRun }>,
) {
  const { result } = await startCmsSyncRunWorkflow(req.scope).run()
  res.status(201).json({ run: await retrieveCmsSyncRun(req.scope, result.id) })
}
