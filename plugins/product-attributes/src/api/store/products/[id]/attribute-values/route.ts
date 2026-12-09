import type { MedusaResponse, MedusaStoreRequest } from "@medusajs/framework/http"
import {
  listStoreProductAttributeValues,
  type StoreProductAttributeValue,
} from "../../../../projections/product-attribute-value"

export async function GET(
  req: MedusaStoreRequest,
  res: MedusaResponse<{ product_attribute_values: StoreProductAttributeValue[] }>
) {
  const salesChannelIds = req.publishable_key_context.sales_channel_ids
  res.status(200).json({
    product_attribute_values: await listStoreProductAttributeValues(req.scope, req.params.id, salesChannelIds),
  })
}
