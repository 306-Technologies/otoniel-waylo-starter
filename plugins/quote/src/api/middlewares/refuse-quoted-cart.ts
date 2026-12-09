import type {
  MedusaNextFunction,
  MedusaRequest,
  MedusaResponse,
} from "@medusajs/framework/http"
import { quoteRuleError } from "../../errors"
import { QUOTE_MODULE } from "../../modules/quote"
import type QuoteModuleService from "../../modules/quote/service"

// A cart that was quoted can't also be checked out. Route middleware, not a
// completeCartWorkflow hook: Medusa allows one handler per hook and the
// company plugin owns that one.
export async function refuseQuotedCart(
  req: MedusaRequest,
  _res: MedusaResponse,
  next: MedusaNextFunction
) {
  try {
    const quotes = req.scope.resolve<QuoteModuleService>(QUOTE_MODULE)
    const [quote] = await quotes.listQuotes(
      { cart_id: req.params.id },
      { select: ["id"], take: 1 }
    )

    if (quote) {
      throw quoteRuleError("cart_quoted")
    }

    next()
  } catch (error) {
    next(error)
  }
}
