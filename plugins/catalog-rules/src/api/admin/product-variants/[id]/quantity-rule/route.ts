import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpsertQuantityRule } from "../../../../../schemas/quantity-rules"
import { deleteQuantityRuleWorkflow, upsertQuantityRuleWorkflow } from "../../../../../workflows"
import { type QuantityRule, retrieveQuantityRule, retrieveVariantQuantityRule } from "../../../../projections/quantity-rule"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ quantity_rule: QuantityRule | null }>) {
  res.status(200).json({ quantity_rule: await retrieveVariantQuantityRule(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpsertQuantityRule>,
  res: MedusaResponse<{ quantity_rule: QuantityRule }>
) {
  const { result } = await upsertQuantityRuleWorkflow(req.scope).run({
    input: { ...req.validatedBody, variant_id: req.params.id },
  })
  res.status(200).json({ quantity_rule: await retrieveQuantityRule(req.scope, result.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  const { result } = await deleteQuantityRuleWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: result.id, object: "quantity_rule", deleted: true })
}
