import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { Import } from "@waylo-commerce/types"
import type { RemoveImportProducts } from "../../../../../../schemas/import"
import { removeImportProductsWorkflow } from "../../../../../../workflows/remove-import-products"
import { retrieveImport } from "../../../../../projections/import"

export async function POST(
  req: AuthenticatedMedusaRequest<RemoveImportProducts>,
  res: MedusaResponse<{ import: Import; removed: string[] }>,
) {
  const { result } = await removeImportProductsWorkflow(req.scope).run({
    input: { id: req.params.id, product_ids: req.validatedBody.ids },
  })
  res.status(200).json({ import: await retrieveImport(req.scope, req.params.id), removed: result })
}
