import { batchPriceListPricesWorkflow } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { planTierChanges, type TierInput } from "../../price-tiers/tiers"
import { type LoadListPriceTiersInput, loadListPriceTiersStep } from "./steps/load-list-price-tiers"
import { validatePriceTiersStep } from "./steps/validate-price-tiers"

export type SetVariantPriceTiersInput = LoadListPriceTiersInput & { tiers: TierInput[] }

// Replaces a variant's quantity tiers in one price list and currency. Tiers are native price list prices, so the
// cart prices them and the price list's customer groups and dates decide who gets them.
export const setVariantPriceTiersWorkflow = createWorkflow(
  "set-variant-price-tiers",
  function (input: SetVariantPriceTiersInput) {
    const tiers = validatePriceTiersStep(transform({ input }, ({ input }) => input.tiers))
    const stored = loadListPriceTiersStep(
      transform({ input }, ({ input }) => ({
        variant_id: input.variant_id,
        price_list_id: input.price_list_id,
        currency_code: input.currency_code,
      }))
    )
    const data = transform({ input, tiers, stored }, ({ input, tiers, stored }) => {
      const changes = planTierChanges(stored, tiers)
      const price = (tier: TierInput) => ({
        variant_id: input.variant_id,
        currency_code: input.currency_code,
        amount: tier.amount,
        min_quantity: tier.min_quantity,
        max_quantity: tier.max_quantity,
      })
      return {
        id: input.price_list_id,
        create: changes.create.map(price),
        update: changes.update.map((tier) => ({ id: tier.id, ...price(tier) })),
        delete: changes.delete,
      }
    })
    batchPriceListPricesWorkflow.runAsStep({ input: { data } })
    return new WorkflowResponse(transform({ input }, ({ input }) => ({ variant_id: input.variant_id })))
  }
)
