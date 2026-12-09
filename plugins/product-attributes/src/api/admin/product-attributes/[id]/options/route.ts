import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminCreateProductAttributeOption } from "../../../../../schemas/product-attributes"
import { createProductAttributeOptionWorkflow } from "../../../../../workflows"
import {
  type ProductAttributeOption,
  retrieveProductAttributeOption,
} from "../../../../projections/product-attribute"

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateProductAttributeOption>,
  res: MedusaResponse<{ product_attribute_option: ProductAttributeOption }>
) {
  const { result } = await createProductAttributeOptionWorkflow(req.scope).run({
    input: { attribute_id: req.params.id, ...req.validatedBody },
  })
  res.status(201).json({
    product_attribute_option: await retrieveProductAttributeOption(req.scope, req.params.id, result.id),
  })
}
