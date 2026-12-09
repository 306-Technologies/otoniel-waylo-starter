import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpdateProductAttribute } from "../../../../schemas/product-attributes"
import { deleteProductAttributeWorkflow, updateProductAttributeWorkflow } from "../../../../workflows"
import { type ProductAttribute, retrieveProductAttribute } from "../../../projections/product-attribute"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ product_attribute: ProductAttribute }>) {
  res.status(200).json({ product_attribute: await retrieveProductAttribute(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateProductAttribute>,
  res: MedusaResponse<{ product_attribute: ProductAttribute }>
) {
  await updateProductAttributeWorkflow(req.scope).run({ input: { id: req.params.id, ...req.validatedBody } })
  res.status(200).json({ product_attribute: await retrieveProductAttribute(req.scope, req.params.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  await deleteProductAttributeWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: req.params.id, object: "product_attribute", deleted: true })
}
