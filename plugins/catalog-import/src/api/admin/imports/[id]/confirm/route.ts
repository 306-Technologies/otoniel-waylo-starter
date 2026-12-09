import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Import } from "@waylo-commerce/types"
import { confirmImportWorkflow } from "../../../../../workflows/confirm-import"
import { retrieveImport } from "../../../../projections/import"

export async function POST(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ import: Import }>) {
  await confirmImportWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ import: await retrieveImport(req.scope, req.params.id) })
}
