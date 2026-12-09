import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { taxRuleService } from "../../shared-steps/tax-rule-data"

export type UpsertVariantMeasureInput = {
  variant_id: string
  net_weight: number | null
  net_volume: number | null
}

type Previous =
  | { created: string }
  | { updated: { id: string; net_weight: number | null; net_volume: number | null } }

const numberOrNull = (value: unknown) => (value === null || value === undefined ? null : Number(value))

export const upsertVariantMeasureStep = createStep(
  "upsert-variant-measure",
  async (input: UpsertVariantMeasureInput, { container }) => {
    const service = taxRuleService(container)
    const fields = { net_weight: input.net_weight, net_volume: input.net_volume }
    let existing = (await service.listVariantMeasures({ variant_id: input.variant_id }))[0]

    if (!existing) {
      try {
        const created = await service.createVariantMeasures({ variant_id: input.variant_id, ...fields })
        return new StepResponse<{ id: string }, Previous>({ id: created.id }, { created: created.id })
      } catch (error) {
        // A concurrent save created it first (unique per variant): update that one.
        existing = (await service.listVariantMeasures({ variant_id: input.variant_id }))[0]
        if (!existing) {
          throw error
        }
      }
    }

    await service.updateVariantMeasures({ id: existing.id, ...fields })
    return new StepResponse<{ id: string }, Previous>(
      { id: existing.id },
      {
        updated: {
          id: existing.id,
          net_weight: numberOrNull(existing.net_weight),
          net_volume: numberOrNull(existing.net_volume),
        },
      }
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    const service = taxRuleService(container)
    if ("created" in previous) {
      await service.deleteVariantMeasures(previous.created)
      return
    }
    await service.updateVariantMeasures(previous.updated)
  }
)
