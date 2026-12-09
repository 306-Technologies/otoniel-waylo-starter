import type { IProductModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { listTierPrices, pricingService, variantPriceSets } from "../../../price-tiers/tier-prices"
import type { StoredTier } from "../../../price-tiers/tiers"

export type LoadListPriceTiersInput = { variant_id: string; price_list_id: string; currency_code: string }

export const loadListPriceTiersStep = createStep(
  "load-list-price-tiers",
  async (input: LoadListPriceTiersInput, { container }) => {
    const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
    const [[variant], [priceList]] = await Promise.all([
      products.listProductVariants({ id: input.variant_id }, { select: ["id"] }),
      pricingService(container).listPriceLists({ id: [input.price_list_id] }, { select: ["id"] }),
    ])
    if (!variant) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${input.variant_id} was not found`)
    }
    if (!priceList) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Price list with id ${input.price_list_id} was not found`)
    }
    const priceSetId = (await variantPriceSets(container, [input.variant_id])).get(input.variant_id)
    if (!priceSetId) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Variant ${input.variant_id} has no price set`)
    }
    const stored = await listTierPrices(container, priceSetId, {
      price_list_id: input.price_list_id,
      currency_code: input.currency_code,
    })
    return new StepResponse<StoredTier[]>(
      stored.map(({ id, min_quantity, max_quantity, amount }) => ({ id, min_quantity, max_quantity, amount }))
    )
  }
)
