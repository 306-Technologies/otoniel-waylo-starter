import { z } from "zod"
import { ATTRIBUTE_TYPES, type CreateProductAttribute, type ProductAttribute, type UpdateProductAttribute } from "../types"

const rankField = z
  .string()
  .trim()
  .refine((value) => /^\d+$/.test(value) && Number(value) <= 10000, {
    message: "Enter a whole number from 0 to 10000",
  })

export const AttributeFormSchema = z
  .object({
    label: z.string().trim().min(1, "Enter a label").max(100),
    handle: z
      .string()
      .trim()
      .min(1, "Enter a handle")
      .max(64)
      .regex(/^[a-z0-9][a-z0-9_-]*$/, "Use lowercase letters, digits, - and _"),
    type: z.enum(ATTRIBUTE_TYPES),
    unit: z.string().trim().max(20),
    is_filterable: z.boolean(),
    is_visible: z.boolean(),
    rank: rankField,
    options: z.array(z.string().trim().min(1).max(200)).max(200),
  })
  .refine(
    (values) => new Set(values.options.map((option) => option.toLowerCase())).size === values.options.length,
    { path: ["options"], message: "Options must be unique" }
  )

export type AttributeFormValues = z.infer<typeof AttributeFormSchema>

export const toHandle = (label: string): string =>
  label
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64)

export const emptyAttributeForm = (): AttributeFormValues => ({
  label: "",
  handle: "",
  type: "text",
  unit: "",
  is_filterable: false,
  is_visible: true,
  rank: "0",
  options: [],
})

export const toCreateBody = (values: AttributeFormValues): CreateProductAttribute => ({
  label: values.label,
  handle: values.handle,
  type: values.type,
  unit: values.type === "number" ? values.unit || null : null,
  is_filterable: values.is_filterable,
  is_visible: values.is_visible,
  rank: Number(values.rank),
  ...(values.type === "select" || values.type === "multi_select"
    ? { options: values.options.map((value, index) => ({ value, rank: index })) }
    : {}),
})

export const AttributeEditFormSchema = z.object({
  label: z.string().trim().min(1, "Enter a label").max(100),
  unit: z.string().trim().max(20),
  is_filterable: z.boolean(),
  is_visible: z.boolean(),
  rank: rankField,
})

export type AttributeEditFormValues = z.infer<typeof AttributeEditFormSchema>

export const toEditFormValues = (attribute: ProductAttribute): AttributeEditFormValues => ({
  label: attribute.label,
  unit: attribute.unit ?? "",
  is_filterable: attribute.is_filterable,
  is_visible: attribute.is_visible,
  rank: String(attribute.rank),
})

export const toUpdateBody = (attribute: ProductAttribute, values: AttributeEditFormValues): UpdateProductAttribute => ({
  label: values.label,
  ...(attribute.type === "number" ? { unit: values.unit || null } : {}),
  is_filterable: values.is_filterable,
  is_visible: values.is_visible,
  rank: Number(values.rank),
})

export const OptionFormSchema = z.object({
  value: z.string().trim().min(1, "Enter a value").max(200),
  rank: rankField,
})

export type OptionFormValues = z.infer<typeof OptionFormSchema>
