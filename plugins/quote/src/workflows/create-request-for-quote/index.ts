import {
  beginOrderEditOrderWorkflow,
  createOrdersWorkflow,
  emitEventStep,
} from "@medusajs/medusa/core-flows"
import { OrderStatus } from "@medusajs/framework/utils"
import {
  createWorkflow,
  transform,
  when,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { assertCompanyPermissionStep } from "@waylo-commerce/company/workflows"
import { createQuoteMessageStep } from "../shared-steps/create-quote-message"
import { createQuotesStep } from "./steps/create-quotes"
import { getOpenOrderChangeStep } from "./steps/get-open-order-change"
import {
  validateQuoteCartStep,
  type QuoteCartAddress,
} from "./steps/validate-quote-cart"

const toOrderAddress = (address: QuoteCartAddress | null) =>
  address
    ? {
        first_name: address.first_name ?? undefined,
        last_name: address.last_name ?? undefined,
        company: address.company ?? undefined,
        address_1: address.address_1 ?? undefined,
        address_2: address.address_2 ?? undefined,
        city: address.city ?? undefined,
        province: address.province ?? undefined,
        postal_code: address.postal_code ?? undefined,
        country_code: address.country_code ?? undefined,
        phone: address.phone ?? undefined,
      }
    : undefined

export type CreateRequestForQuoteInput = {
  cart_id: string
  customer_id: string
  message?: string
}

// From the B2B Starter: copies the buyer's cart into a native draft order and
// opens an order edit on it, which holds the merchant's price and quantity
// changes until the buyer accepts. Adds the company permission, cart checks,
// the company id, and the quote.requested event.
export const createRequestForQuoteWorkflow = createWorkflow(
  "create-request-for-quote",
  function (input: CreateRequestForQuoteInput) {
    const membership = assertCompanyPermissionStep({
      customer_id: input.customer_id,
      permission: "shop",
      requireActiveCompany: true,
    })
    const cart = validateQuoteCartStep(input)

    // Lines keep the cart's prices. Shipping is left to the merchant's edit:
    // cart shipping methods can't be copied onto a new order as they are.
    const orderInput = transform({ cart }, ({ cart }) => ({
      is_draft_order: true,
      status: OrderStatus.DRAFT,
      sales_channel_id: cart.sales_channel_id ?? undefined,
      customer_id: cart.customer_id ?? undefined,
      email: cart.email ?? undefined,
      billing_address: toOrderAddress(cart.billing_address),
      shipping_address: toOrderAddress(cart.shipping_address),
      items: (cart.items ?? []).map((item) => ({
        title: item.title,
        subtitle: item.subtitle ?? undefined,
        thumbnail: item.thumbnail ?? undefined,
        quantity: item.quantity,
        unit_price: item.unit_price,
        is_tax_inclusive: item.is_tax_inclusive,
        product_id: item.product_id ?? undefined,
        variant_id: item.variant_id ?? undefined,
      })),
      region_id: cart.region_id ?? undefined,
      promo_codes: (cart.promotions ?? []).flatMap((promotion) =>
        promotion?.code ? [promotion.code] : []
      ),
      currency_code: cart.currency_code,
    }))

    const draftOrder = createOrdersWorkflow.runAsStep({ input: orderInput })

    const orderEditInput = transform({ draftOrder }, ({ draftOrder }) => ({
      order_id: draftOrder.id,
      description: "Quote",
    }))

    beginOrderEditOrderWorkflow.runAsStep({ input: orderEditInput })

    // The starter stored the edit preview's id here, which is the order's id.
    const orderChange = getOpenOrderChangeStep({ order_id: draftOrder.id })

    const quoteInput = transform(
      { input, membership, draftOrder, orderChange },
      ({ input, membership, draftOrder, orderChange }) => ({
        company_id: membership.company_id,
        customer_id: input.customer_id,
        cart_id: input.cart_id,
        draft_order_id: draftOrder.id,
        order_change_id: orderChange.id,
      })
    )

    const quote = createQuotesStep(quoteInput)

    when("create-first-quote-message", { input }, ({ input }) =>
      Boolean(input.message)
    ).then(() => {
      const messageInput = transform({ input, quote }, ({ input, quote }) => ({
        quote_id: quote.id,
        customer_id: input.customer_id,
        text: input.message ?? "",
      }))
      const message = createQuoteMessageStep(messageInput)
      const messageEvent = transform({ message }, ({ message }) => ({
        id: message.id,
        quote_id: message.quote_id,
      }))

      emitEventStep({
        eventName: "quote-message.created",
        data: messageEvent,
      }).config({ name: "emit-first-quote-message-created" })
    })

    const eventData = transform({ quote }, ({ quote }) => ({ id: quote.id }))

    emitEventStep({ eventName: "quote.requested", data: eventData }).config({
      name: "emit-quote-requested",
    })

    return new WorkflowResponse({ quote })
  }
)
