import { z } from "@medusajs/framework/zod"

export const MAX_BATCH_ITEMS = 500

export const SourceIdSchema = z.string().trim().min(1).max(255)

export const duplicates = (ids: string[]) => [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))]

export const syncBatchSchema = <Item extends z.ZodType<{ source_id: string }>>(item: Item, maxItems = MAX_BATCH_ITEMS) =>
  z
    .strictObject({
      source_system: z
        .string()
        .trim()
        .min(1)
        .max(64)
        .regex(/^[a-z0-9][a-z0-9_.-]*$/, "source_system is lower case letters, digits, '_', '.' or '-'"),
      items: z.array(item).min(1).max(maxItems),
    })
    .superRefine((body, ctx) => {
      const repeated = duplicates(body.items.map(({ source_id }) => source_id))
      if (repeated.length) {
        ctx.addIssue({
          code: "custom",
          path: ["items"],
          message: `Each source_id appears once per batch: ${repeated.slice(0, 5).join(", ")}`,
        })
      }
    })

