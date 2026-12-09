import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, getVariantAvailability, QueryContext } from "@medusajs/framework/utils"
import type { StoreApiComponents } from "@waylo-commerce/types"
import { type CustomerCart, listSellableVariants } from "./carts"
import { mergeQuickOrderRows, type QuickOrderRow, type QuickOrderRowError } from "./rows"

export type QuickOrderLookup = StoreApiComponents["schemas"]["QuickOrderLookup"]

type PricedVariant = { id: string; calculated_price: { calculated_amount: number | null } | null }
type CustomerRow = { groups: { id: string }[] | null }

async function unitPrices(
  container: MedusaContainer,
  cart: CustomerCart,
  customerId: string,
  variantIds: string[]
): Promise<Map<string, number | null>> {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data: customers } = await query.graph({
    entity: "customer",
    fields: ["groups.id"],
    filters: { id: customerId },
  })
  const [customer]: CustomerRow[] = customers
  const { data } = await query.graph({
    entity: "variant",
    fields: ["id", "calculated_price.calculated_amount"],
    filters: { id: variantIds },
    context: {
      calculated_price: QueryContext({
        region_id: cart.region_id,
        currency_code: cart.currency_code,
        customer: { groups: (customer?.groups ?? []).map(({ id }) => ({ id })) },
      }),
    },
  })
  const priced: PricedVariant[] = data
  return new Map(
    priced.map((variant) => {
      const amount = variant.calculated_price?.calculated_amount
      return [variant.id, amount == null ? null : Number(amount)]
    })
  )
}

// Read only: matches rows to variants the cart can hold and prices them for the buyer. Adding is a separate call.
export async function lookupQuickOrderRows(
  container: MedusaContainer,
  cart: CustomerCart,
  customerId: string,
  rows: QuickOrderRow[],
  rowErrors: QuickOrderRowError[] = []
): Promise<QuickOrderLookup> {
  const { merged, errors } = mergeQuickOrderRows(rows)
  const variants = merged.length
    ? await listSellableVariants(container, { sku: merged.map(({ sku }) => sku) }, cart.sales_channel_id)
    : []
  const bySku = new Map(variants.map((variant) => [variant.sku, variant]))
  const variantIds = variants.map(({ id }) => id)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const [prices, availability] = variantIds.length
    ? await Promise.all([
        unitPrices(container, cart, customerId, variantIds),
        getVariantAvailability(query, { variant_ids: variantIds, sales_channel_id: cart.sales_channel_id }),
      ])
    : [new Map<string, number | null>(), {}]

  const quantityAt = new Map(rows.map(({ row, quantity }) => [row, quantity]))
  const lines: QuickOrderLookup["lines"] = []
  const notFound: QuickOrderRowError[] = []
  for (const row of merged) {
    const variant = bySku.get(row.sku)
    if (!variant) {
      notFound.push(
        ...row.rows.map((at) => ({ row: at, sku: row.sku, quantity: quantityAt.get(at) ?? null, reason: "not_found" as const }))
      )
      continue
    }
    lines.push({
      sku: row.sku,
      quantity: row.quantity,
      rows: row.rows,
      variant_id: variant.id,
      product_id: variant.product_id,
      product_title: variant.product_title,
      variant_title: variant.title,
      thumbnail: variant.thumbnail,
      unit_price: prices.get(variant.id) ?? null,
      currency_code: cart.currency_code,
      available_quantity: availability[variant.id]?.availability ?? null,
    })
  }
  return {
    lines,
    errors: [...rowErrors, ...errors, ...notFound].sort((a, b) => a.row - b.row),
  }
}
