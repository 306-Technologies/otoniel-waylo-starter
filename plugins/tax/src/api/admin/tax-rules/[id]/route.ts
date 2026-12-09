import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpdateTaxRule } from "../../../../schemas/tax-rules"
import { deleteTaxRuleWorkflow, updateTaxRuleWorkflow } from "../../../../workflows"
import { retrieveTaxRule, type TaxRule } from "../../../projections/tax-rule"

export async function GET(req: AuthenticatedMedusaRequest, res: MedusaResponse<{ tax_rule: TaxRule }>) {
  res.status(200).json({ tax_rule: await retrieveTaxRule(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpdateTaxRule>,
  res: MedusaResponse<{ tax_rule: TaxRule }>
) {
  await updateTaxRuleWorkflow(req.scope).run({ input: { id: req.params.id, ...req.validatedBody } })
  res.status(200).json({ tax_rule: await retrieveTaxRule(req.scope, req.params.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  await deleteTaxRuleWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: req.params.id, object: "tax_rule", deleted: true })
}
