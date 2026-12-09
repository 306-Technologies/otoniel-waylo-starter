import { mutate } from "@/lib/data/mutate"
import * as cart from "@/lib/data/server/cart"
import { B2BCart } from "@/types/global"
import { HttpTypes } from "@medusajs/types"
import { createServerFn } from "@tanstack/react-start"

const formData = (data: unknown) => {
  if (!(data instanceof FormData)) {
    throw new Error("Expected form data")
  }
  return data
}

const retrieveCartFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((id: string | undefined) => id)
  .handler(({ data }) => cart.retrieveCart(data))

const updateCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: HttpTypes.StoreUpdateCart) => data)
  .handler(({ data }) => cart.updateCart(data))

const addToCartBulkFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(
    (data: {
      lineItems: HttpTypes.StoreAddCartLineItem[]
      countryCode: string
    }) => data
  )
  .handler(({ data }) => cart.addToCartBulk(data))

const updateLineItemFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(
    (data: { lineId: string; data: HttpTypes.StoreUpdateCartLineItem }) => data
  )
  .handler(({ data }) => cart.updateLineItem(data))

const deleteLineItemFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((lineId: string) => lineId)
  .handler(({ data }) => cart.deleteLineItem(data))

const emptyCartFn = createServerFn({
  method: "POST",
  strict: { output: false },
}).handler(() => cart.emptyCart())

const setShippingMethodFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { cartId: string; shippingMethodId: string }) => data)
  .handler(({ data }) => cart.setShippingMethod(data))

const initiatePaymentSessionFn = createServerFn({
  method: "POST",
  strict: false,
})
  .validator(
    (data: {
      cart: B2BCart
      data: { provider_id: string; context?: Record<string, unknown>; data?: Record<string, unknown> }
    }) => data
  )
  .handler(({ data }) => cart.initiatePaymentSession(data.cart, data.data))

const applyPromotionsFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((codes: string[]) => codes)
  .handler(({ data }) => cart.applyPromotions(data))

const submitPromotionFormFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => cart.submitPromotionForm(null, data))

const setShippingAddressFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => cart.setShippingAddress(data))

const setBillingAddressFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => cart.setBillingAddress(data))

const setContactDetailsFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator(formData)
  .handler(({ data }) => cart.setContactDetails(null, data))

const placeOrderFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((cartId: string | undefined) => cartId)
  .handler(({ data }) => cart.placeOrder(data))

export const retrieveCart = (id?: string) => retrieveCartFn({ data: id })

export const updateCart = (data: HttpTypes.StoreUpdateCart) =>
  mutate(() => updateCartFn({ data }))

export const addToCartBulk = (data: {
  lineItems: HttpTypes.StoreAddCartLineItem[]
  countryCode: string
}) => mutate(() => addToCartBulkFn({ data }))

export const updateLineItem = (data: {
  lineId: string
  data: HttpTypes.StoreUpdateCartLineItem
}) => mutate(() => updateLineItemFn({ data }))

export const deleteLineItem = (lineId: string) =>
  mutate(() => deleteLineItemFn({ data: lineId }))

export const emptyCart = () => mutate(() => emptyCartFn())

export const setShippingMethod = (data: {
  cartId: string
  shippingMethodId: string
}) => mutate(() => setShippingMethodFn({ data }))

export const initiatePaymentSession = (
  cart: B2BCart,
  data: { provider_id: string; context?: Record<string, unknown>; data?: Record<string, unknown> }
) => mutate(() => initiatePaymentSessionFn({ data: { cart, data } }))

export const applyPromotions = (codes: string[]) =>
  mutate(() => applyPromotionsFn({ data: codes }))

export const submitPromotionForm = (_currentState: unknown, data: FormData) =>
  mutate(() => submitPromotionFormFn({ data }))

export const setShippingAddress = (data: FormData) =>
  mutate(() => setShippingAddressFn({ data }))

export const setBillingAddress = (data: FormData) =>
  mutate(() => setBillingAddressFn({ data }))

export const setContactDetails = (_currentState: unknown, data: FormData) =>
  mutate(() => setContactDetailsFn({ data }))

export const placeOrder = (cartId?: string) =>
  mutate(() => placeOrderFn({ data: cartId }))
