import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { z } from "@medusajs/framework/zod"
import type { QuoteStatus } from "@waylo-commerce/types"
import { quoteRuleError } from "../../errors"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"

export type QuoteOrderGuard = {
  // "always": the route would bypass the quote or close its order edit.
  // "unless_pending_merchant": line edits, allowed while the merchant has it.
  refuse: "always" | "unless_pending_merchant"
  // Where the order is: the `:id` path param, `order_id` in the body
  // (beginning an order edit), or an order change id in the path.
  orderIdFrom: "params" | "body" | "order_change"
}

const OrderIdBodySchema = z.object({ order_id: z.string() })

const CLOSED_STATUSES: QuoteStatus[] = ["accepted", "merchant_rejected", "expired"]

// Guards Medusa's own draft order and order edit admin routes for a quote's
// draft order, so the buyer accepts exactly what was sent (ADR 0006).
export function guardQuoteOrder({ refuse, orderIdFrom }: QuoteOrderGuard) {
  return async (
    req: MedusaRequest,
    _res: MedusaResponse,
    next: MedusaNextFunction
  ) => {
    try {
      const id =
        orderIdFrom === "body"
          ? OrderIdBodySchema.safeParse(req.body).data?.order_id
          : req.params.id

      if (!id) {
        return next()
      }

      const quotes = req.scope.resolve<QuoteModuleService>(QUOTE_MODULE)
      const [quote] = await quotes.listQuotes(
        orderIdFrom === "order_change"
          ? { order_change_id: id }
          : { draft_order_id: id },
        { select: ["id", "status"], take: 1 }
      )
      // Once a quote is closed its order is the merchant's again: an accepted
      // quote's order is an ordinary placed order, and a rejected or expired
      // quote's draft order can be cleaned up.
      const allowed =
        !quote ||
        CLOSED_STATUSES.includes(quote.status) ||
        (refuse === "unless_pending_merchant" &&
          quote.status === "pending_merchant")

      if (!allowed) {
        throw quoteRuleError("quote_not_editable")
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}
