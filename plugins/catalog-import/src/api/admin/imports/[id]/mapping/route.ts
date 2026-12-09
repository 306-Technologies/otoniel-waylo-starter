import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Import } from "@waylo-commerce/types"
import type { UpdateImportMapping } from "../../../../../schemas/import"
import { updateImportMappingWorkflow } from "../../../../../workflows/update-import-mapping"
import { retrieveImport } from "../../../../projections/import"

export async function POST(
  req: AuthenticatedMedusaRequest<UpdateImportMapping>,
  res: MedusaResponse<{ import: Import }>,
) {
  await updateImportMappingWorkflow(req.scope).run({
    input: { id: req.params.id, mapping: req.validatedBody.mapping },
  })
  res.status(200).json({ import: await retrieveImport(req.scope, req.params.id) })
}
