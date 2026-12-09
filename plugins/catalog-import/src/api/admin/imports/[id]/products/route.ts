import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { ImportProduct } from "@waylo-commerce/types"
import type { ListImportProductsQuery } from "../../../../../schemas/import"
import { listImportProducts } from "../../../../projections/import"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, ListImportProductsQuery>,
  res: MedusaResponse<{
    import_products: ImportProduct[]
    count: number
    limit: number
    offset: number
  }>,
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const { action, outcome } = req.validatedQuery
  const { import_products, count } = await listImportProducts(
    req.scope,
    req.params.id,
    {
      action: action === undefined ? undefined : [action].flat(),
      outcome: outcome === undefined ? undefined : [outcome].flat(),
    },
    { skip, take },
  )
  res.status(200).json({ import_products, count, limit: take ?? import_products.length, offset: skip })
}
