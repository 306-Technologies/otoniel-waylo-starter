import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import { listProductPriceTiers, type VariantPriceTier } from "../../../../../price-tiers/calculate"
import type { StoreListPriceTiersQuery } from "../../../../../schemas/price-tiers"

export async function GET(
  req: MedusaStoreRequest<unknown, StoreListPriceTiersQuery>,
  res: MedusaResponse<{ price_tiers: VariantPriceTier[] }>
) {
  const auth = req.auth_context
  const price_tiers = await listProductPriceTiers(req.scope, {
    product_id: req.params.id,
    region_id: req.validatedQuery.region_id,
    sales_channel_ids: req.publishable_key_context.sales_channel_ids,
    customer_id: auth?.actor_type === "customer" && auth.actor_id ? auth.actor_id : null,
  })
  res.status(200).json({ price_tiers })
}
