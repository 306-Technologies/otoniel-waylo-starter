import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { emitEventStep } from "@medusajs/medusa/core-flows"
import { ProductVariantWorkflowEvents } from "@medusajs/framework/utils"
import type { SyncOutcome } from "../../data-sync/types"
import { planVariantPricesSyncStep, type SyncVariantPricesInput } from "./steps/plan-variant-prices-sync"
import { writeBasePricesStep } from "./steps/write-base-prices"

// Sets a synced variant's base price in each listed currency. The variant workflows would replace its whole
// price set, dropping other currencies, price list prices and tiers, so only the listed base prices change.
export const syncVariantPricesWorkflow = createWorkflow("sync-variant-prices", function (input: SyncVariantPricesInput) {
  const plan = planVariantPricesSyncStep(input)

  when("write-synced-prices", { plan }, ({ plan }) => plan.prices.length > 0).then(() => {
    writeBasePricesStep(transform({ plan }, ({ plan }) => ({ price_set_id: plan.price_set_id, prices: plan.prices })))
    emitEventStep({
      eventName: ProductVariantWorkflowEvents.UPDATED,
      data: transform({ plan }, ({ plan }) => [{ id: plan.variant_id }]),
    })
  })

  return new WorkflowResponse(
    transform({ plan }, ({ plan }): SyncOutcome => ({ status: plan.prices.length ? "updated" : "unchanged", id: plan.variant_id })),
  )
})
