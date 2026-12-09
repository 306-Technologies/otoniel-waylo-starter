import { z } from "@medusajs/framework/zod"
import { MappingSchema } from "./mapping.schema"

export const PLATFORMS = ["shopify", "woocommerce", "bigcommerce", "magento", "wix", "opencart", "waylo"] as const

const MappingJson = z.string().transform((value, context) => {
  let parsed: unknown
  try {
    parsed = JSON.parse(value)
  } catch {
    context.addIssue({ code: "custom", message: "mapping isn't valid JSON" })
    return z.NEVER
  }
  const result = MappingSchema.safeParse(parsed)
  if (!result.success) {
    context.addIssue({ code: "custom", message: "mapping must map field keys to a column, a list of columns or null" })
    return z.NEVER
  }
  return result.data
})

// A multipart body, so every value arrives as a string.
export const CreateImportSchema = z.object({
  platform: z.enum(PLATFORMS),
  currency_code: z.string().length(3),
  sales_channel_id: z.string().min(1),
  stock_location_id: z.string().min(1).optional(),
  image_base_url: z.url({ protocol: /^https$/ }).max(500).optional(),
  mapping: MappingJson.optional(),
})

export type CreateImport = z.infer<typeof CreateImportSchema>
