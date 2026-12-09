import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpsertQuantityRule } from "../../../../../schemas/quantity-rules"
import { deleteProductQuantityRuleWorkflow, upsertProductQuantityRuleWorkflow } from "../../../../../workflows"
import {
  type ProductQuantityRule,
  retrieveProductQuantityRule,
  retrieveProductQuantityRuleOf,
} from "../../../../projections/quantity-rule"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ quantity_rule: ProductQuantityRule | null }>
) {
  res.status(200).json({ quantity_rule: await retrieveProductQuantityRuleOf(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpsertQuantityRule>,
  res: MedusaResponse<{ quantity_rule: ProductQuantityRule }>
) {
  const { result } = await upsertProductQuantityRuleWorkflow(req.scope).run({
    input: { ...req.validatedBody, product_id: req.params.id },
  })
  res.status(200).json({ quantity_rule: await retrieveProductQuantityRule(req.scope, result.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  const { result } = await deleteProductQuantityRuleWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: result.id, object: "product_quantity_rule", deleted: true })
}
