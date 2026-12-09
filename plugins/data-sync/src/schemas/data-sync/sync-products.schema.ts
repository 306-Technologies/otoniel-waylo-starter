import { z } from "@medusajs/framework/zod"
import { duplicates, SourceIdSchema, syncBatchSchema } from "./sync-batch.schema"

const Text = z.string().trim().min(1)

const SyncProductOptionSchema = z.strictObject({
  title: Text.max(100),
  values: z.array(Text.max(100)).min(1).max(100),
})

const SyncProductVariantSchema = z.strictObject({
  source_id: SourceIdSchema,
  title: Text.max(255),
  sku: Text.max(255).nullable().default(null),
  barcode: Text.max(255).nullable().default(null),
  options: z.record(z.string(), Text.max(100)).default({}),
  manage_inventory: z.boolean().default(true),
  allow_backorder: z.boolean().default(false),
  weight: z.number().nonnegative().nullable().default(null),
})

export const SyncProductItemSchema = z
  .strictObject({
    source_id: SourceIdSchema,
    title: Text.max(255),
    handle: Text.max(255)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "handle is lower case letters, digits and single dashes")
      .optional(),
    description: z.string().max(10000).nullable().default(null),
    status: z.enum(["draft", "published"]).optional(),
    options: z.array(SyncProductOptionSchema).max(3).default([]),
    variants: z.array(SyncProductVariantSchema).min(1).max(100),
    sales_channel_ids: z.array(Text).max(20).optional(),
    shipping_profile_id: Text.optional(),
  })
  .superRefine((product, ctx) => {
    const repeated = duplicates(product.variants.map(({ source_id }) => source_id))
    if (repeated.length) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: `Each variant source_id appears once: ${repeated.join(", ")}` })
    }
    if (!product.options.length && product.variants.length > 1) {
      ctx.addIssue({ code: "custom", path: ["options"], message: "A product with several variants needs options" })
    }
    const titles = product.options.map(({ title }) => title)
    product.variants.forEach((variant, index) => {
      const keys = Object.keys(variant.options)
      const valid =
        keys.length === titles.length &&
        product.options.every(({ title, values }) => values.includes(variant.options[title] ?? ""))
      if (!valid) {
        ctx.addIssue({
          code: "custom",
          path: ["variants", index, "options"],
          message: "Give the variant one value, from the product's values, for each product option",
        })
      }
    })
    const combinations = product.variants.map(({ options }) => JSON.stringify(titles.map((title) => options[title])))
    if (new Set(combinations).size !== combinations.length) {
      ctx.addIssue({ code: "custom", path: ["variants"], message: "Each variant needs its own combination of option values" })
    }
  })

export const MAX_PRODUCT_ITEMS = 200
export const MAX_VARIANTS_PER_REQUEST = 2000

export const SyncProductsSchema = syncBatchSchema(SyncProductItemSchema, MAX_PRODUCT_ITEMS).superRefine((body, ctx) => {
  const total = body.items.reduce((sum, product) => sum + product.variants.length, 0)
  if (total > MAX_VARIANTS_PER_REQUEST) {
    ctx.addIssue({
      code: "custom",
      path: ["items"],
      message: `A request carries up to ${MAX_VARIANTS_PER_REQUEST} variants in all; this one has ${total}`,
    })
  }
})

export type SyncProductItem = z.infer<typeof SyncProductItemSchema>
export type SyncProductVariant = SyncProductItem["variants"][number]
export type SyncProductsBody = z.infer<typeof SyncProductsSchema>
