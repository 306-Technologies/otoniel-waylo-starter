import { z } from "@medusajs/framework/zod"
import type { AdminApiComponents } from "@waylo-commerce/types"
import { ATTRIBUTE_TYPES, isChoiceType } from "../../attributes/values"
import { AdminCreateProductAttributeOptionSchema } from "./create-product-attribute-option.schema"

export const AttributeUnitSchema = z.string().trim().max(20).nullable()

export const AdminCreateProductAttributeSchema = z
  .strictObject({
    handle: z
      .string()
      .min(1)
      .max(64)
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "handle may only contain lowercase letters, digits, - and _"),
    label: z.string().trim().min(1).max(100),
    type: z.enum(ATTRIBUTE_TYPES),
    unit: AttributeUnitSchema.optional(),
    is_filterable: z.boolean().default(false),
    is_visible: z.boolean().default(true),
    rank: z.number().int().min(0).max(10000).default(0),
    options: z.array(AdminCreateProductAttributeOptionSchema).max(200).optional(),
  })
  .refine((attribute) => isChoiceType(attribute.type) || !attribute.options?.length, {
    path: ["options"],
    message: "options are only accepted for select and multi_select attributes",
  })
  .refine((attribute) => attribute.type === "number" || !attribute.unit, {
    path: ["unit"],
    message: "unit is only accepted for number attributes",
  })
  .refine(
    (attribute) => {
      const values = (attribute.options ?? []).map((option) => option.value.toLowerCase())
      return new Set(values).size === values.length
    },
    { path: ["options"], message: "option values must be unique" }
  ) satisfies z.ZodType<AdminApiComponents["schemas"]["AdminCreateProductAttribute"]>

export type AdminCreateProductAttribute = z.infer<typeof AdminCreateProductAttributeSchema>
