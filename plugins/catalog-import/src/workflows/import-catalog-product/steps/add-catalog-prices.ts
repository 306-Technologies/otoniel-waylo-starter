import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { type BasePrice, basePrices, priceSetsOf } from "./catalog-prices"

// Only the chosen currency's base price changes; updating prices through the product or variant workflows would
// replace the whole price list, dropping other currencies, region and tier prices (ADR 0022). The new prices are
// added first and the old ones removed by the next step, so a failure never leaves a variant without a price.
export const addCatalogPricesStep = createStep(
  "add-catalog-prices",
  async (input: { currency_code: string; prices: { variant_id: string; amount: number }[] }, { container }) => {
    const priceSetOf = await priceSetsOf(container, input.prices.map(({ variant_id }) => variant_id))
    const priceSetIds = [...new Set(priceSetOf.values())]
    const before = await basePrices(container, priceSetIds, input.currency_code)
    const changes = input.prices.flatMap(({ variant_id, amount }) => {
      const priceSetId = priceSetOf.get(variant_id)
      const current = before.filter((price) => price.price_set_id === priceSetId)
      return priceSetId && !(current.length === 1 && current[0].amount === amount) ? [{ priceSetId, amount, replaced: current }] : []
    })
    if (!changes.length) {
      return new StepResponse<BasePrice[], string[]>([], [])
    }
    const pricing = container.resolve(Modules.PRICING)
    await pricing.addPrices(
      changes.map(({ priceSetId, amount }) => ({ priceSetId, prices: [{ currency_code: input.currency_code, amount }] })),
    )
    const beforeIds = new Set(before.map(({ id }) => id))
    let added: BasePrice[]
    try {
      added = (await basePrices(container, priceSetIds, input.currency_code)).filter(({ id }) => !beforeIds.has(id))
    } catch (error) {
      // Medusa doesn't compensate the step that threw, so the prices just added are removed here.
      const after = await basePrices(container, priceSetIds, input.currency_code).catch(() => [])
      const stray = after.filter(({ id }) => !beforeIds.has(id)).map(({ id }) => id)
      if (stray.length) {
        await pricing.removePrices(stray)
      }
      throw error
    }
    return new StepResponse(
      changes.flatMap(({ replaced }) => replaced),
      added.map(({ id }) => id),
    )
  },
  async (added, { container }) => {
    if (!added?.length) return
    await container.resolve(Modules.PRICING).removePrices(added)
  },
)
