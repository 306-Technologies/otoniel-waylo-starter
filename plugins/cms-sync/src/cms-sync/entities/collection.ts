import { z } from "@medusajs/framework/zod"
import { defineSyncEntity } from "./types"

export const collection = defineSyncEntity({
  name: "collection",
  collection: "catalog-collections",
  queryEntity: "product_collection",
  fields: ["id", "handle", "title"],
  events: [
    "product-collection.created",
    "product-collection.updated",
    "product-collection.deleted",
  ],
  childEvents: [],
  schema: z.object({ id: z.string(), handle: z.string(), title: z.string() }),
  dependsOn: () => [],
  toDocument: (record) => ({ handle: record.handle, title: record.title }),
})
