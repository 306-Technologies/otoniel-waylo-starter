import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminSetPriceTiers } from "../../../../../schemas/price-tiers"
import { setVariantPriceTiersWorkflow } from "../../../../../workflows"
import { listVariantPriceTiers, type PriceTier } from "../../../../projections/price-tier"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ price_tiers: PriceTier[] }>) {
  res.status(200).json({ price_tiers: await listVariantPriceTiers(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminSetPriceTiers>,
  res: MedusaResponse<{ price_tiers: PriceTier[] }>
) {
  await setVariantPriceTiersWorkflow(req.scope).run({ input: { ...req.validatedBody, variant_id: req.params.id } })
  res.status(200).json({ price_tiers: await listVariantPriceTiers(req.scope, req.params.id) })
}
