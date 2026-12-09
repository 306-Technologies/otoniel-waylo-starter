import type { BigNumberInput } from "@medusajs/framework/types"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"
import { quoteRuleError } from "../../../errors"
import { QUOTE_MODULE } from "../../../modules/quote"
import type QuoteModuleService from "../../../modules/quote/service"
import { assertQuotesEnabled } from "../../../quotes/quote-settings"

export type QuoteCartAddress = {
  first_name: string | null
  last_name: string | null
  company: string | null
  address_1: string | null
  address_2: string | null
  city: string | null
  province: string | null
  postal_code: string | null
  country_code: string | null
  phone: string | null
}

export type QuoteCartItem = {
  title: string
  subtitle: string | null
  thumbnail: string | null
  quantity: BigNumberInput
  unit_price: BigNumberInput
  is_tax_inclusive: boolean
  product_id: string | null
  variant_id: string | null
}

export type QuoteCart = {
  id: string
  customer_id: string | null
  completed_at: Date | string | null
  sales_channel_id: string | null
  currency_code: string
  region_id: string | null
  email: string | null
  shipping_address: QuoteCartAddress | null
  billing_address: QuoteCartAddress | null
  items: QuoteCartItem[] | null
  promotions: ({ code: string | null } | null)[] | null
}

export type ValidateQuoteCartStepInput = {
  cart_id: string
  customer_id: string
}

// The starter took any cart id. This checks quotes are on, the cart is the
// caller's (404 otherwise), and it can still be quoted. Read-only.
export const validateQuoteCartStep = createStep(
  "validate-quote-cart",
  async (input: ValidateQuoteCartStepInput, { container }) => {
    await assertQuotesEnabled(container)

    const query = container.resolve(ContainerRegistrationKeys.QUERY)
    const { data } = await query.graph({
      entity: "cart",
      fields: [
        "id",
        "customer_id",
        "completed_at",
        "sales_channel_id",
        "currency_code",
        "region_id",
        "email",
        "shipping_address.*",
        "billing_address.*",
        "items.*",
        "promotions.code",
      ],
      filters: { id: input.cart_id },
    })
    const carts: QuoteCart[] = data
    const cart = carts[0]

    if (!cart || cart.customer_id !== input.customer_id) {
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `Cart with id ${input.cart_id} was not found`
      )
    }

    if (cart.completed_at) {
      throw quoteRuleError("cart_completed")
    }

    const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
    const [existing] = await quotes.listQuotes(
      { cart_id: cart.id },
      { take: 1, select: ["id"] }
    )

    if (existing) {
      throw quoteRuleError("cart_quoted")
    }

    if (!cart.items?.length) {
      throw quoteRuleError("cart_empty")
    }

    return new StepResponse(cart)
  }
)
