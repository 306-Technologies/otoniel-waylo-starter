import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { StoreApiComponents } from "@waylo-commerce/types"
import { listSellableVariants } from "../../../quick-order/carts"

export type ReorderSkippedLine = StoreApiComponents["schemas"]["ReorderSkippedLine"]

export type ResolveReorderItemsInput = { order_id: string; customer_id: string; sales_channel_id: string }

export type ReorderItems = {
  items: { variant_id: string; quantity: number }[]
  skipped: ReorderSkippedLine[]
}

type OrderRow = {
  id: string
  customer_id: string | null
  items: { title: string; variant_id: string | null; quantity: number | string }[] | null
}

export const resolveReorderItemsStep = createStep(
  "resolve-reorder-items",
  async (input: ResolveReorderItemsInput, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "order",
      fields: ["id", "customer_id", "items.title", "items.variant_id", "items.quantity"],
      filters: { id: input.order_id },
    })
    const [order]: OrderRow[] = data
    if (!order || order.customer_id !== input.customer_id) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Order with id ${input.order_id} was not found`)
    }
    const lines = (order.items ?? []).map((item) => ({ ...item, quantity: Number(item.quantity) }))
    const variantIds = [...new Set(lines.flatMap((line) => (line.variant_id ? [line.variant_id] : [])))]
    const sellable = variantIds.length
      ? await listSellableVariants(container, { id: variantIds }, input.sales_channel_id)
      : []
    const sold = new Set(sellable.map(({ id }) => id))

    const quantities = new Map<string, number>()
    const skipped: ReorderSkippedLine[] = []
    for (const line of lines) {
      if (!line.variant_id) {
        skipped.push({ title: line.title, variant_id: null, quantity: line.quantity, reason: "custom_item" })
      } else if (!sold.has(line.variant_id)) {
        skipped.push({ title: line.title, variant_id: line.variant_id, quantity: line.quantity, reason: "variant_unavailable" })
      } else {
        quantities.set(line.variant_id, (quantities.get(line.variant_id) ?? 0) + line.quantity)
      }
    }
    const items = [...quantities].map(([variant_id, quantity]) => ({ variant_id, quantity }))
    return new StepResponse<ReorderItems>({ items, skipped })
  }
)
