import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { type CustomerCart, retrieveCustomerCart } from "../../quick-order/carts"

export type AssertCustomerCartInput = { cart_id: string; customer_id: string }

export const assertCustomerCartStep = createStep(
  "assert-customer-cart",
  async (input: AssertCustomerCartInput, { container }) => {
    return new StepResponse<CustomerCart>(await retrieveCustomerCart(container, input.cart_id, input.customer_id))
  }
)
