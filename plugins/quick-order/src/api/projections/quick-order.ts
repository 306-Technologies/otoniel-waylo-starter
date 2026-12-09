import type { StoreApiPaths } from "@waylo-commerce/types"

type JsonOf<Response> = Response extends { content: { "application/json": infer Body } } ? Body : never

export type BulkAddResponse = JsonOf<
  StoreApiPaths["/store/carts/{id}/line-items/bulk"]["post"]["responses"]["200"]
>
export type ReorderResponse = JsonOf<StoreApiPaths["/store/orders/{id}/reorder"]["post"]["responses"]["200"]>
