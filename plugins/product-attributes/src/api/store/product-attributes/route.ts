import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { StoreListProductAttributesQuery } from "../../../schemas/product-attributes"
import { listStoreProductAttributes, type StoreProductAttribute } from "../../projections/product-attribute"

export async function GET(
  req: MedusaRequest<unknown, StoreListProductAttributesQuery>,
  res: MedusaResponse<{ product_attributes: StoreProductAttribute[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const { product_attributes, count } = await listStoreProductAttributes(req.scope, { skip, take })
  res.status(200).json({ product_attributes, count, limit: take ?? product_attributes.length, offset: skip })
}
