import { z } from "@medusajs/framework/zod"
import { defineSyncEntity, resolved } from "./types"

const idRow = z.object({ id: z.string() })
const idRows = z.array(idRow).nullish()
const ids = (rows: z.infer<typeof idRows>) => (rows ?? []).map((row) => row.id)

const variantRow = z.object({ product_id: z.string().nullish() })
const optionRow = z.object({ products: idRows })
const optionValueRow = z.object({
  option: z.object({ products: idRows }).nullish(),
})

// Products with their options and variants embedded (docs/specs/content/catalog.md). Variant,
// option and option value events carry only their own id, so they look up their products. An
// option can be shared by several products in Medusa 2.22.
export const product = defineSyncEntity({
  name: "product",
  collection: "catalog-products",
  queryEntity: "product",
  fields: [
    "id",
    "handle",
    "title",
    "subtitle",
    "description",
    "status",
    "options.id",
    "options.title",
    "options.values.id",
    "options.values.value",
    "variants.id",
    "variants.title",
    "variants.sku",
    "variants.options.id",
    "categories.id",
    "collection.id",
  ],
  events: ["product.created", "product.updated", "product.deleted"],
  childEvents: [
    {
      events: [
        "product-variant.created",
        "product-variant.updated",
        "product-variant.deleted",
      ],
      queryEntity: "product_variant",
      fields: ["id", "product_id"],
      ids: (row) => {
        const id = variantRow.parse(row).product_id
        return id ? [id] : []
      },
    },
    {
      events: [
        "product-option.created",
        "product-option.updated",
        "product-option.deleted",
      ],
      queryEntity: "product_option",
      fields: ["id", "products.id"],
      ids: (row) => ids(optionRow.parse(row).products),
    },
    {
      events: ["product-option-value.updated", "product-option-value.deleted"],
      queryEntity: "product_option_value",
      fields: ["id", "option.products.id"],
      ids: (row) => ids(optionValueRow.parse(row).option?.products),
    },
  ],
  schema: z.object({
    id: z.string(),
    handle: z.string(),
    title: z.string(),
    subtitle: z.string().nullish(),
    description: z.string().nullish(),
    status: z.string(),
    options: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          values: z
            .array(z.object({ id: z.string(), value: z.string() }))
            .nullish(),
        }),
      )
      .nullish(),
    variants: z
      .array(
        z.object({
          id: z.string(),
          title: z.string(),
          sku: z.string().nullish(),
          options: idRows,
        }),
      )
      .nullish(),
    categories: idRows,
    collection: idRow.nullish(),
  }),
  dependsOn: (record) => [
    { entity: "category", medusaIds: ids(record.categories) },
    {
      entity: "collection",
      medusaIds: record.collection ? [record.collection.id] : [],
    },
  ],
  toDocument: (record, payloadIdOf) => ({
    handle: record.handle,
    title: record.title,
    subtitle: record.subtitle ?? null,
    description: record.description ?? null,
    status: record.status,
    options: (record.options ?? []).map((option) => ({
      medusaId: option.id,
      title: option.title,
      values: (option.values ?? []).map((value) => ({
        medusaId: value.id,
        value: value.value,
      })),
    })),
    variants: (record.variants ?? []).map((variant) => ({
      medusaId: variant.id,
      title: variant.title,
      sku: variant.sku ?? null,
      optionValueIds: ids(variant.options),
    })),
    categories: ids(record.categories).map(resolved(payloadIdOf, "category")),
    collection: record.collection
      ? resolved(payloadIdOf, "collection")(record.collection.id)
      : null,
  }),
})
