import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminSetProductAttributeValues } from "../../../../../schemas/product-attributes"
import { setProductAttributeValuesWorkflow } from "../../../../../workflows"
import {
  type AdminProductAttributeValue,
  listAdminProductAttributeValues,
} from "../../../../projections/product-attribute-value"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ product_attribute_values: AdminProductAttributeValue[] }>
) {
  res.status(200).json({ product_attribute_values: await listAdminProductAttributeValues(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminSetProductAttributeValues>,
  res: MedusaResponse<{ product_attribute_values: AdminProductAttributeValue[] }>
) {
  await setProductAttributeValuesWorkflow(req.scope).run({
    input: { product_id: req.params.id, values: req.validatedBody.values },
  })
  res.status(200).json({ product_attribute_values: await listAdminProductAttributeValues(req.scope, req.params.id) })
}
