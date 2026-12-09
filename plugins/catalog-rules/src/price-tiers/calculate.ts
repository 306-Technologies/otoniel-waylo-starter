import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, MedusaError, ProductStatus, QueryContext } from "@medusajs/framework/utils"
import type { StoreApiComponents } from "@waylo-commerce/types"
import { pricingService, variantPriceSets } from "./tier-prices"
import { type PricePoint, priceBreakpoints, tiersFromPoints } from "./tiers"

export type VariantPriceTier = StoreApiComponents["schemas"]["VariantPriceTier"]

export type ProductPriceTiersInput = {
  product_id: string
  region_id: string
  sales_channel_ids: string[]
  customer_id: string | null
}

type ProductRow = { id: string; variants: { id: string }[] | null }
type RegionRow = { id: string; currency_code: string }
type CustomerRow = { groups: { id: string }[] | null }
type ChannelLink = { product_id: string }
const MAX_BREAKPOINTS = 100
const BREAKPOINT_BATCH = 5

type PricedVariant = { id: string; calculated_price: { calculated_amount: number | null } | null }

type PricingContext = {
  region_id: string
  currency_code: string
  customer?: { groups: { id: string }[] }
}

async function loadProduct(container: MedusaContainer, input: ProductPriceTiersInput): Promise<ProductRow> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const notFound = new MedusaError(MedusaError.Types.NOT_FOUND, `Product with id ${input.product_id} was not found`)
  if (!input.sales_channel_ids.length) {
    throw notFound
  }
  const [{ data: products }, { data: channels }] = await Promise.all([
    query.graph({
      entity: "product",
      fields: ["id", "variants.id"],
      filters: { id: input.product_id, status: ProductStatus.PUBLISHED },
    }),
    query.graph({
      entity: "product_sales_channel",
      fields: ["product_id"],
      filters: { product_id: input.product_id, sales_channel_id: input.sales_channel_ids },
    }),
  ])
  const rows: ProductRow[] = products
  const links: ChannelLink[] = channels
  if (!rows[0] || !links.length) {
    throw notFound
  }
  return rows[0]
}

// The same context Medusa's store product routes and carts price with: the region and the customer's groups.
async function pricingContext(container: MedusaContainer, input: ProductPriceTiersInput): Promise<PricingContext> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: regions }, customers] = await Promise.all([
    query.graph({ entity: "region", fields: ["id", "currency_code"], filters: { id: input.region_id } }),
    input.customer_id
      ? query.graph({ entity: "customer", fields: ["groups.id"], filters: { id: input.customer_id } })
      : null,
  ])
  const [region]: RegionRow[] = regions
  if (!region) {
    throw new MedusaError(MedusaError.Types.INVALID_DATA, `Region with id ${input.region_id} was not found`)
  }
  const context: PricingContext = { region_id: region.id, currency_code: region.currency_code }
  if (customers) {
    const [customer]: CustomerRow[] = customers.data
    context.customer = { groups: (customer?.groups ?? []).map(({ id }) => ({ id })) }
  }
  return context
}

// Prices every quantity where any of the variant's prices in the currency starts or stops, so the tiers are what
// the cart would charge, whichever price list wins.
export async function listProductPriceTiers(
  container: MedusaContainer,
  input: ProductPriceTiersInput
): Promise<VariantPriceTier[]> {
  const [product, context] = await Promise.all([loadProduct(container, input), pricingContext(container, input)])
  const variantIds = (product.variants ?? []).map(({ id }) => id)
  const priceSets = await variantPriceSets(container, variantIds)
  if (!priceSets.size) {
    return []
  }
  const prices = await pricingService(container).listPrices(
    { price_set_id: [...priceSets.values()], currency_code: context.currency_code },
    { select: ["id", "price_set_id", "min_quantity", "max_quantity"], take: null }
  )
  const pointsByVariant = new Map<string, number[]>()
  for (const [variantId, priceSetId] of priceSets) {
    const ranges = prices
      .filter((price) => price.price_set_id === priceSetId)
      .map((price) => ({
        min_quantity: price.min_quantity == null ? null : Number(price.min_quantity),
        max_quantity: price.max_quantity == null ? null : Number(price.max_quantity),
      }))
    pointsByVariant.set(variantId, priceBreakpoints(ranges))
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const pointsOf = new Map<string, PricePoint[]>()
  const allQuantities = [...new Set([...pointsByVariant.values()].flat())].sort((a, b) => a - b)
  if (allQuantities.length > MAX_BREAKPOINTS) {
    container
      .resolve(ContainerRegistrationKeys.LOGGER)
      .debug(`[price-tiers] Product ${input.product_id} has ${allQuantities.length} price breakpoints; showing the first ${MAX_BREAKPOINTS}`)
  }
  const quantities = allQuantities.slice(0, MAX_BREAKPOINTS)
  for (let start = 0; start < quantities.length; start += BREAKPOINT_BATCH) {
    await Promise.all(
    quantities.slice(start, start + BREAKPOINT_BATCH).map(async (quantity) => {
      const ids = [...pointsByVariant].filter(([, points]) => points.includes(quantity)).map(([id]) => id)
      const { data } = await query.graph({
        entity: "variant",
        fields: ["id", "calculated_price.calculated_amount"],
        filters: { id: ids },
        context: { calculated_price: QueryContext({ ...context, quantity }) },
      })
      const priced: PricedVariant[] = data
      const byId = new Map(priced.map((variant) => [variant.id, variant.calculated_price?.calculated_amount]))
      for (const id of ids) {
        const amount = byId.get(id)
        pointsOf.set(id, [...(pointsOf.get(id) ?? []), { quantity, amount: amount == null ? null : Number(amount) }])
      }
    })
    )
  }

  return variantIds.flatMap((variantId) => {
    const tiers = tiersFromPoints(pointsOf.get(variantId) ?? [])
    if (tiers.length < 2) {
      return []
    }
    return tiers.map((tier) => ({ variant_id: variantId, currency_code: context.currency_code, ...tier }))
  })
}
