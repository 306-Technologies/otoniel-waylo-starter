import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Import } from "@waylo-commerce/types"
import { cancelImportWorkflow } from "../../../../../workflows/cancel-import"
import { retrieveImport } from "../../../../projections/import"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ import: Import }>) {
  await cancelImportWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ import: await retrieveImport(req.scope, req.params.id) })
}
