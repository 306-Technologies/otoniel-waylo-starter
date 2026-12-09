import { z } from "@medusajs/framework/zod"

// The request takes no input; the cart and buyer come from the path and
// session. Anything sent is refused.
export const RequestCartApprovalSchema = z.strictObject({})
