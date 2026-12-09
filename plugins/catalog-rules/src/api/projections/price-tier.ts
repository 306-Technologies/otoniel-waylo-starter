import type { IProductModuleService, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { listTierPrices, type TierPrice, variantPriceSets } from "../../price-tiers/tier-prices"

export type PriceTier = AdminApiComponents["schemas"]["PriceTier"]

const toPriceTier = (variantId: string, tier: TierPrice): PriceTier => ({
  id: tier.id,
  variant_id: variantId,
  price_list: tier.price_list,
  currency_code: tier.currency_code,
  min_quantity: tier.min_quantity,
  max_quantity: tier.max_quantity,
  amount: tier.amount,
})

const order = (a: PriceTier, b: PriceTier) =>
  a.price_list.title.localeCompare(b.price_list.title) ||
  a.price_list.id.localeCompare(b.price_list.id) ||
  a.currency_code.localeCompare(b.currency_code) ||
  a.min_quantity - b.min_quantity

export async function listVariantPriceTiers(container: MedusaContainer, variantId: string): Promise<PriceTier[]> {
  const products = container.resolve<IProductModuleService>(Modules.PRODUCT)
  const [[variant], priceSets] = await Promise.all([
    products.listProductVariants({ id: variantId }, { select: ["id"] }),
    variantPriceSets(container, [variantId]),
  ])
  if (!variant) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Product variant with id ${variantId} was not found`)
  }
  const priceSetId = priceSets.get(variantId)
  if (!priceSetId) {
    return []
  }
  const tiers = await listTierPrices(container, priceSetId)
  return tiers.map((tier) => toPriceTier(variantId, tier)).sort(order)
}
