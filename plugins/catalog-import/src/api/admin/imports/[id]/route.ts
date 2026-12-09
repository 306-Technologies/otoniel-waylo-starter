import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Import } from "@waylo-commerce/types"
import { deleteImportWorkflow } from "../../../../workflows/delete-import"
import { retrieveImport } from "../../../projections/import"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ import: Import }>) {
  res.status(200).json({ import: await retrieveImport(req.scope, req.params.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: "import"; deleted: true }>,
) {
  await deleteImportWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: req.params.id, object: "import", deleted: true })
}
