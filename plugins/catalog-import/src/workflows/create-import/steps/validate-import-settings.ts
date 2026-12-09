import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { z } from "@medusajs/framework/zod"

export type ImportSettings = {
  currency_code: string
  sales_channel_id: string
  stock_location_id: string | null
}

const StoreRows = z.array(
  z.object({ supported_currencies: z.array(z.object({ currency_code: z.string() })).nullable() }),
)

// The currency, sales channel and stock location must be the store's own.
export const validateImportSettingsStep = createStep(
  "validate-import-settings",
  async (input: ImportSettings, { container }) => {
    const query = container.resolve(ContainerRegistrationKeys.QUERY)

    const { data: stores } = await query.graph({ entity: "store", fields: ["supported_currencies.currency_code"] })
    const currencies = StoreRows.parse(stores).flatMap(({ supported_currencies }) =>
      (supported_currencies ?? []).map(({ currency_code }) => currency_code.toLowerCase()),
    )
    if (!currencies.includes(input.currency_code.toLowerCase())) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The store doesn't sell in ${input.currency_code.toUpperCase()}`,
      )
    }

    const { data: channels } = await query.graph({
      entity: "sales_channel",
      fields: ["id"],
      filters: { id: input.sales_channel_id },
    })
    if (!channels.length) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, `Sales channel ${input.sales_channel_id} was not found`)
    }

    if (input.stock_location_id) {
      const { data: locations } = await query.graph({
        entity: "stock_location",
        fields: ["id"],
        filters: { id: input.stock_location_id },
      })
      if (!locations.length) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          `Stock location ${input.stock_location_id} was not found`,
        )
      }
    }

    return new StepResponse({ ...input, currency_code: input.currency_code.toLowerCase() })
  },
)
