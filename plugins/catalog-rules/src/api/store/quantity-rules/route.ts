import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { StoreListQuantityRulesQuery } from "../../../schemas/quantity-rules"
import { listPublishedQuantityRules, type QuantityRule } from "../../projections/quantity-rule"

export async function GET(
  req: MedusaRequest<unknown, StoreListQuantityRulesQuery>,
  res: MedusaResponse<{ quantity_rules: QuantityRule[] }>
) {
  res.status(200).json({ quantity_rules: await listPublishedQuantityRules(req.scope, req.validatedQuery.variant_id) })
}
