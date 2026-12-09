import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { BasePrice } from "./catalog-prices"

export const removeReplacedCatalogPricesStep = createStep(
  "remove-replaced-catalog-prices",
  async (input: { currency_code: string; replaced: BasePrice[] }, { container }) => {
    if (input.replaced.length) {
      await container.resolve(Modules.PRICING).removePrices(input.replaced.map(({ id }) => id))
    }
    return new StepResponse(undefined, input)
  },
  async (removed, { container }) => {
    if (!removed?.replaced.length) return
    await container.resolve(Modules.PRICING).addPrices(
      removed.replaced.map(({ price_set_id, amount }) => ({
        priceSetId: price_set_id,
        prices: [{ currency_code: removed.currency_code, amount }],
      })),
    )
  },
)
