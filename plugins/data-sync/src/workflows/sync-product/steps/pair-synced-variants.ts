import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { pairVariants, type ProductSyncPlan } from "../../../data-sync/plan-product"

type VariantRow = {
  id: string
  options: { value: string; option: { title: string } | null }[] | null
}

// Variants are matched to their source IDs by option values, which Medusa keeps unique within a product.
export const pairSyncedVariantsStep = createStep(
  "pair-synced-variants",
  async (input: { product_id: string | null; plan: Pick<ProductSyncPlan, "variants"> }, { container }) => {
    if (!input.product_id) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, "The product was not saved")
    }
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
      entity: "product_variant",
      fields: ["id", "options.value", "options.option.title"],
      filters: { product_id: input.product_id },
    })
    const rows: VariantRow[] = data
    const current = rows.map(({ id, options }) => ({
      id,
      options: Object.fromEntries((options ?? []).flatMap(({ value, option }) => (option ? [[option.title, value]] : []))),
    }))
    return new StepResponse({ product_id: input.product_id, variants: pairVariants(input.plan, current) })
  },
)
