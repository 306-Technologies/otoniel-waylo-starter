import type { IStoreModuleService } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"

// The company's currency: the one given, which the store must support, or
// the store's default currency. Read-only, so no compensation.
export const resolveCompanyCurrencyStep = createStep(
  "resolve-company-currency",
  async (input: { currency_code?: string }, { container }) => {
    const stores = container.resolve<IStoreModuleService>(Modules.STORE)
    const [store] = await stores.listStores(
      {},
      { relations: ["supported_currencies"], take: 1 }
    )
    const supported = store?.supported_currencies ?? []

    if (!input.currency_code) {
      const fallback = supported.find((currency) => currency.is_default)

      if (!fallback) {
        throw new MedusaError(
          MedusaError.Types.INVALID_DATA,
          "The store has no default currency. Send currency_code."
        )
      }

      return new StepResponse(fallback.currency_code)
    }

    if (!supported.some((c) => c.currency_code === input.currency_code)) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        `The store doesn't support the currency ${input.currency_code}.`
      )
    }

    return new StepResponse(input.currency_code)
  }
)
