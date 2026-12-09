import { z } from "@medusajs/framework/zod"
import { defineSyncEntity, resolved } from "./types"

export const category = defineSyncEntity({
  name: "category",
  collection: "catalog-categories",
  queryEntity: "product_category",
  fields: [
    "id",
    "handle",
    "name",
    "description",
    "parent_category_id",
    "rank",
    "is_active",
    "is_internal",
  ],
  events: [
    "product-category.created",
    "product-category.updated",
    "product-category.deleted",
  ],
  childEvents: [],
  schema: z.object({
    id: z.string(),
    handle: z.string(),
    name: z.string(),
    description: z.string().nullish(),
    parent_category_id: z.string().nullish(),
    rank: z.number().nullish(),
    is_active: z.boolean(),
    is_internal: z.boolean(),
  }),
  dependsOn: (record) => [
    {
      entity: "category",
      medusaIds: record.parent_category_id ? [record.parent_category_id] : [],
    },
  ],
  toDocument: (record, payloadIdOf) => ({
    handle: record.handle,
    name: record.name,
    description: record.description ?? null,
    parent: record.parent_category_id
      ? resolved(payloadIdOf, "category")(record.parent_category_id)
      : null,
    rank: record.rank ?? null,
    isActive: record.is_active,
    isInternal: record.is_internal,
  }),
})
