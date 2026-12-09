import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"

const ValueSchema = z.union([z.string(), z.number(), z.boolean(), z.array(z.string()).max(50)])

export const AdminSetProductAttributeValuesSchema = z
  .strictObject({
    values: z
      .array(
        z.strictObject({
          attribute_id: z.string().min(1).max(100),
          value: ValueSchema.nullable(),
        })
      )
      .min(1)
      .max(200),
  })
  .refine(
    ({ values }) => new Set(values.map((entry) => entry.attribute_id)).size === values.length,
    { path: ["values"], message: "each attribute may only be listed once" }
  ) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminSetProductAttributeValues"]>

export type AdminSetProductAttributeValues = z.infer<typeof AdminSetProductAttributeValuesSchema>
