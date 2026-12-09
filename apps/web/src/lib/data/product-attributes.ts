import * as attributes from "@/lib/data/server/product-attributes"
import { createServerFn } from "@tanstack/react-start"

const listProductSpecificationsFn = createServerFn({
  method: "GET",
  strict: { output: false },
})
  .validator((productId: string) => productId)
  .handler(({ data }) => attributes.listProductSpecifications(data))

const listFilterableAttributesFn = createServerFn({
  method: "GET",
  strict: { output: false },
}).handler(() => attributes.listFilterableAttributes())

export const listProductSpecifications = (productId: string) =>
  listProductSpecificationsFn({ data: productId })

export const listFilterableAttributes = () => listFilterableAttributesFn()
