import type {
  AuthenticatedMedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import type { CmsSyncStatus } from "@waylo-commerce/types"
import { retrieveCmsSyncStatus } from "../../projections/cms-sync"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ status: CmsSyncStatus }>,
) {
  res.status(200).json({ status: await retrieveCmsSyncStatus(req.scope) })
}
