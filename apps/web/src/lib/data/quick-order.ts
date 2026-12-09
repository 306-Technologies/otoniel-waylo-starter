import { mutate } from "@/lib/data/mutate"
import * as quickOrder from "@/lib/data/server/quick-order"
import type { QuickOrderRowInput } from "@/types/quick-order"
import { createServerFn } from "@tanstack/react-start"

const lookupQuickOrderSkusFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { items: QuickOrderRowInput[]; countryCode: string }) => data)
  .handler(({ data }) => quickOrder.lookupQuickOrderSkus(data))

const lookupQuickOrderCsvFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { csv: string; countryCode: string }) => data)
  .handler(({ data }) => quickOrder.lookupQuickOrderCsv(data))

const reorderFn = createServerFn({
  method: "POST",
  strict: { output: false },
})
  .validator((data: { orderId: string; countryCode: string }) => data)
  .handler(({ data }) => quickOrder.reorder(data))

export const lookupQuickOrderSkus = (data: { items: QuickOrderRowInput[]; countryCode: string }) =>
  lookupQuickOrderSkusFn({ data })

export const lookupQuickOrderCsv = (data: { csv: string; countryCode: string }) =>
  lookupQuickOrderCsvFn({ data })

export const reorder = (data: { orderId: string; countryCode: string }) => mutate(() => reorderFn({ data }))
