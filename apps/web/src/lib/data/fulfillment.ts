import * as fulfillment from "@/lib/data/server/fulfillment"
import { createServerFn } from "@tanstack/react-start"

const listCartShippingMethodsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((cartId: string) => cartId)
  .handler(({ data }) => fulfillment.listCartShippingMethods(data))

const listCartFreeShippingPricesFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((cartId: string) => cartId)
  .handler(({ data }) => fulfillment.listCartFreeShippingPrices(data))

export const listCartShippingMethods = (cartId: string) =>
  listCartShippingMethodsFn({ data: cartId })

export const listCartFreeShippingPrices = (cartId: string) =>
  listCartFreeShippingPricesFn({ data: cartId })
