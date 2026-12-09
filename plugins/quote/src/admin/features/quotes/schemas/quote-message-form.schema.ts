import { z } from "zod"

export const QuoteMessageFormSchema = z.object({
  text: z.string().trim().min(1, "Write a message").max(2000),
  item_id: z.string(),
})

export type QuoteMessageFormValues = z.infer<typeof QuoteMessageFormSchema>
