import * as orders from "@/lib/data/server/orders"
import { createServerFn } from "@tanstack/react-start"

const retrieveOrderFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => orders.retrieveOrder(data))

const listOrdersFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: { limit?: number; offset?: number }) => data)
  .handler(({ data }) => orders.listOrders(data.limit, data.offset))

const listCompanyOrdersFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((data: { limit?: number }) => data)
  .handler(({ data }) => orders.listCompanyOrders(data.limit))
const retrieveOrderInvoiceFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => orders.retrieveOrderInvoice(data))

const downloadOrderInvoiceFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((id: string) => id)
  .handler(({ data }) => orders.downloadOrderInvoice(data))

export const retrieveOrder = (id: string) => retrieveOrderFn({ data: id })

export const listOrders = (limit?: number, offset?: number) =>
  listOrdersFn({ data: { limit, offset } })

export const listCompanyOrders = (limit?: number) =>
  listCompanyOrdersFn({ data: { limit } })
export const retrieveOrderInvoice = (id: string) =>
  retrieveOrderInvoiceFn({ data: id })

export const downloadOrderInvoice = (id: string) =>
  downloadOrderInvoiceFn({ data: id })
