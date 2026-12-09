import { z } from "zod"

export const NewImportFormSchema = z.object({
  source: z.string().min(1, "Choose where your products are now"),
  currency_code: z.string().min(1, "Choose the currency your prices are in"),
  sales_channel_id: z.string().min(1, "Choose a sales channel"),
  stock_location_id: z.string(),
  image_base_url: z.union([z.literal(""), z.url({ protocol: /^https$/, message: "Enter an https address" })]),
  reuse_mapping: z.boolean(),
  file: z.instanceof(File, { message: "Choose the exported file" }),
})

export type NewImportFormValues = z.infer<typeof NewImportFormSchema>
