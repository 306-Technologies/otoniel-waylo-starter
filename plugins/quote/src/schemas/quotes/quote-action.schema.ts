import { z } from "@medusajs/framework/zod"

// Accept, reject, ask for changes, and send take no body.
export const QuoteActionSchema = z.strictObject({})

export type QuoteAction = z.infer<typeof QuoteActionSchema>
