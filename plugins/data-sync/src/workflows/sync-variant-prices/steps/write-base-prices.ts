import type { IPricingModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { addedBasePrices, replacedPrices } from "../../../data-sync/plan-prices"
import { listStoredPrices } from "../../../data-sync/stored-prices"

type Written = { added: string[]; replaced: string[] }

async function undo(pricing: IPricingModuleService, written: Written) {
  if (written.added.length) {
    await pricing.removePrices(written.added)
  }
  if (written.replaced.length) {
    await pricing.restorePrices(written.replaced)
  }
}

// Under a lock per price set, so two syncs of one variant can't each keep their own new price. New prices are added
// before the others are soft-deleted, so a failure never leaves a variant without a price.
export const writeBasePricesStep = createStep(
  "write-base-prices",
  async (input: { price_set_id: string; prices: { currency_code: string; amount: number }[] }, { container }) => {
    const pricing = container.resolve(Modules.PRICING)
    const currencies = input.prices.map(({ currency_code }) => currency_code)
    const written = await container.resolve(Modules.LOCKING).execute(
      `data-sync:price-set:${input.price_set_id}`,
      async () => {
        const before = new Set((await listStoredPrices(pricing, input.price_set_id)).map(({ id }) => id))
        const done: Written = { added: [], replaced: [] }
        try {
          await pricing.addPrices({ priceSetId: input.price_set_id, prices: input.prices })
          const stored = await listStoredPrices(pricing, input.price_set_id)
          done.added = addedBasePrices(stored, before, currencies)
          const replaced = replacedPrices(stored, new Set(done.added))
          if (replaced.length) {
            await pricing.softDeletePrices(replaced)
            done.replaced = replaced
          }
          return done
        } catch (error) {
          // Medusa doesn't compensate the step that threw, so this step's own writes are undone here.
          await undo(pricing, done).catch((undoError: unknown) => {
            container
              .resolve(ContainerRegistrationKeys.LOGGER)
              .error(`[data-sync:prices] Couldn't undo a failed write to price set ${input.price_set_id}`, undoError instanceof Error ? undoError : undefined)
          })
          throw error
        }
      },
      { timeout: 30 },
    )
    return new StepResponse(undefined, written)
  },
  async (written, { container }) => {
    if (!written) return
    await undo(container.resolve(Modules.PRICING), written)
  },
)
