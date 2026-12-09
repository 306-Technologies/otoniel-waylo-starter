import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpdateProductAttributeOption } from "../../../../../../schemas/product-attributes"
import { deleteProductAttributeOptionWorkflow, updateProductAttributeOptionWorkflow } from "../../../../../../workflows"
import {
  type ProductAttributeOption,
  retrieveProductAttributeOption,
} from "../../../../../projections/product-attribute"

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateProductAttributeOption>,
  res: MedusaResponse<{ product_attribute_option: ProductAttributeOption }>
) {
  await updateProductAttributeOptionWorkflow(req.scope).run({
    input: { attribute_id: req.params.id, option_id: req.params.option_id, ...req.validatedBody },
  })
  res.status(200).json({
    product_attribute_option: await retrieveProductAttributeOption(req.scope, req.params.id, req.params.option_id),
  })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  await deleteProductAttributeOptionWorkflow(req.scope).run({
    input: { attribute_id: req.params.id, option_id: req.params.option_id },
  })
  res.status(200).json({ id: req.params.option_id, object: "product_attribute_option", deleted: true })
}
