import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ImportProductDetail } from "@waylo-commerce/types"
import { retrieveImportProduct } from "../../../../../projections/import"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ import_product: ImportProductDetail }>,
) {
  res.status(200).json({
    import_product: await retrieveImportProduct(req.scope, req.params.id, req.params.product_id),
  })
}
