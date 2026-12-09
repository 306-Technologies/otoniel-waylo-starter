import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { linkProductsToSalesChannelWorkflow } from "@medusajs/medusa/core-flows"

export const linkCatalogSalesChannelStep = createStep(
  "link-catalog-sales-channel",
  async (input: { product_id: string; sales_channel_id: string | null }, { container }) => {
    if (!input.sales_channel_id) {
      return new StepResponse(undefined, null)
    }
    await linkProductsToSalesChannelWorkflow(container).run({ input: { id: input.sales_channel_id, add: [input.product_id] } })
    return new StepResponse(undefined, { product_id: input.product_id, sales_channel_id: input.sales_channel_id })
  },
  async (added, { container }) => {
    if (!added) return
    await linkProductsToSalesChannelWorkflow(container).run({ input: { id: added.sales_channel_id, remove: [added.product_id] } })
  },
)
