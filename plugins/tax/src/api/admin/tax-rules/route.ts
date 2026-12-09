import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminCreateTaxRule, AdminListTaxRulesQuery } from "../../../schemas/tax-rules"
import { createTaxRuleWorkflow } from "../../../workflows"
import { listTaxRules, retrieveTaxRule, type TaxRule } from "../../projections/tax-rule"

export async function GET(
  req: AuthenticatedMedusaRequest<unknown, AdminListTaxRulesQuery>,
  res: MedusaResponse<{ tax_rules: TaxRule[]; count: number; limit: number; offset: number }>
) {
  const { skip = 0, take } = req.queryConfig.pagination
  const { tax_rules, count } = await listTaxRules(
    req.scope,
    { tax_region_id: req.validatedQuery.tax_region_id },
    { skip, take }
  )
  res.status(200).json({ tax_rules, count, limit: take ?? tax_rules.length, offset: skip })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminCreateTaxRule>,
  res: MedusaResponse<{ tax_rule: TaxRule }>
) {
  const { result } = await createTaxRuleWorkflow(req.scope).run({ input: req.validatedBody })
  res.status(201).json({ tax_rule: await retrieveTaxRule(req.scope, result.id) })
}
