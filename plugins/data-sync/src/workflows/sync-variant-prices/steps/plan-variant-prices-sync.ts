import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { pricesToWrite } from "../../../data-sync/plan-prices"
import { findSyncedVariantId } from "../../../data-sync/source-references"
import { listStoredPrices } from "../../../data-sync/stored-prices"
import type { SyncPriceItem } from "../../../schemas/data-sync/sync-prices.schema"

export type SyncVariantPricesInput = { source_system: string; item: SyncPriceItem }

type PriceSetLink = { price_set_id: string }

export const planVariantPricesSyncStep = createStep(
  "plan-variant-prices-sync",
  async ({ source_system, item }: SyncVariantPricesInput, { container }) => {
    const variantId = await findSyncedVariantId(container, source_system, item.source_id)
    const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
      entity: "product_variant_price_set",
      fields: ["price_set_id"],
      filters: { variant_id: variantId },
    })
    const links: PriceSetLink[] = data
    const priceSetId = links[0]?.price_set_id
    if (!priceSetId) {
      throw new MedusaError(MedusaError.Types.UNEXPECTED_STATE, `Variant ${variantId} has no price set`)
    }
    const stored = await listStoredPrices(
      container.resolve(Modules.PRICING),
      priceSetId,
      item.prices.map(({ currency_code }) => currency_code),
    )
    return new StepResponse({ variant_id: variantId, price_set_id: priceSetId, prices: pricesToWrite(item.prices, stored) })
  },
)
