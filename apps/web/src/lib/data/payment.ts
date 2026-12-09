import * as payment from "@/lib/data/server/payment"
import { createServerFn } from "@tanstack/react-start"

const listCartPaymentMethodsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((regionId: string) => regionId)
  .handler(({ data }) => payment.listCartPaymentMethods(data))

export const listCartPaymentMethods = (regionId: string) =>
  listCartPaymentMethodsFn({ data: regionId })
