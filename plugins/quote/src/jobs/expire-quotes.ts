import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { QUOTE_MODULE } from "../modules/quote"
import type QuoteModuleService from "../modules/quote/service"
import { expireQuoteWorkflow } from "../workflows/expire-quote"

const PAGE_SIZE = 200

// Expires sent or rejected quotes past expires_at. Each quote runs on its
// own, so one failure doesn't stop the rest, and a quote expired by an
// earlier run is skipped by the status filter.
export default async function expireQuotes(container: MedusaContainer) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const quotes = container.resolve<QuoteModuleService>(QUOTE_MODULE)
  const now = new Date()
  let expired = 0
  let failed = 0

  for (;;) {
    const due = await quotes.listQuotes(
      {
        status: ["pending_customer", "customer_rejected"],
        expires_at: { $lte: now },
      },
      { select: ["id"], take: PAGE_SIZE, order: { expires_at: "ASC" }, skip: failed }
    )

    for (const quote of due) {
      try {
        await expireQuoteWorkflow(container).run({
          input: { quote_id: quote.id },
        })
        expired += 1
      } catch (error) {
        failed += 1
        logger.error(
          `[quote:expire] Failed to expire quote ${quote.id}`,
          error instanceof Error ? error : new Error(String(error))
        )
      }
    }

    if (due.length < PAGE_SIZE) {
      break
    }
  }

  logger.info(`[quote:expire] Expired ${expired} quotes`)
}

export const config = {
  name: "expire-quotes",
  schedule: "*/15 * * * *",
}
