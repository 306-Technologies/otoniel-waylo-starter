import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminListTaxRuleProductsQuery } from "../../../schemas/variant-measures"
import { listProductsWithMeasure, type TaxRuleProduct } from "../../projections/variant-measure"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListTaxRuleProductsQuery>,
  res: MedusaResponse<{ products: TaxRuleProduct[]; count: number; limit: number; offset: number }>
) {
  const { measure, q, limit, offset } = req.validatedQuery
  const { products, count } = await listProductsWithMeasure(req.scope, { measure, q }, { skip: offset, take: limit })
  res.status(200).json({ products, count, limit, offset })
}
