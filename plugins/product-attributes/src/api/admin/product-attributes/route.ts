import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminCreateProductAttribute, AdminListProductAttributesQuery } from "../../../schemas/product-attributes"
import { createProductAttributeWorkflow } from "../../../workflows"
import {
  listProductAttributes,
  type ProductAttribute,
  retrieveProductAttribute,
} from "../../projections/product-attribute"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListProductAttributesQuery>,
  res: MedusaResponse<{ product_attributes: ProductAttribute[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take, order } = req.queryConfig.pagination
  const { product_attributes, count } = await listProductAttributes(
    req.scope,
    { q: req.validatedQuery.q, is_filterable: req.validatedQuery.is_filterable },
    { skip, take, order }
  )
  res.status(200).json({ product_attributes, count, limit: take ?? product_attributes.length, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateProductAttribute>,
  res: MedusaResponse<{ product_attribute: ProductAttribute }>
) {
  const { result } = await createProductAttributeWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(201).json({ product_attribute: await retrieveProductAttribute(req.scope, result.id) })
}
