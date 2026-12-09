import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import type { AdminUpsertVariantMeasure } from "../../../../../schemas/variant-measures"
import { deleteVariantMeasureWorkflow, upsertVariantMeasureWorkflow } from "../../../../../workflows"
import {
  retrieveVariantMeasure,
  retrieveVariantMeasureForVariant,
  type VariantMeasure,
} from "../../../../projections/variant-measure"

export async function GET(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ variant_measure: VariantMeasure | null }>
) {
  res.status(200).json({ variant_measure: await retrieveVariantMeasureForVariant(req.scope, req.params.id) })
}

export async function POST(
  req: AuthenticatedMedusaRequest<AdminUpsertVariantMeasure>,
  res: MedusaResponse<{ variant_measure: VariantMeasure }>
) {
  const { result } = await upsertVariantMeasureWorkflow(req.scope).run({
    input: {
      variant_id: req.params.id,
      net_weight: req.validatedBody.net_weight ?? null,
      net_volume: req.validatedBody.net_volume ?? null,
    },
  })
  res.status(200).json({ variant_measure: await retrieveVariantMeasure(req.scope, result.id) })
}

export async function DELETE(
  req: AuthenticatedMedusaRequest,
  res: MedusaResponse<{ id: string; object: string; deleted: boolean }>
) {
  const { result } = await deleteVariantMeasureWorkflow(req.scope).run({ input: req.params.id })
  res.status(200).json({ id: result.id, object: "variant_measure", deleted: true })
}
