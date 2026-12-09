import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { linkOrderToCompanyWorkflow } from "../workflows/link-order-to-company"

const LOOKBACK_HOURS = 48
const PAGE_SIZE = 200

// Safety net for the order.placed subscriber: links recent orders that have a
// company but no company link. Idempotent. Turn off with
// COMPANY_ORDER_RECONCILE=false.
export default async function reconcileOrderCompanies(
  container: MedusaContainer
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  if (process.env.COMPANY_ORDER_RECONCILE === "false") {
    logger.info("[company:reconcile-orders] Skipped, turned off by env")
    return
  }

  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const since = new Date(Date.now() - LOOKBACK_HOURS * 60 * 60 * 1000)
  let linked = 0

  for (let skip = 0; ; skip += PAGE_SIZE) {
    const { data } = await query.graph({
      entity: "cart",
      fields: ["id", "order.id"],
      filters: { completed_at: { $gte: since } },
      pagination: { skip, take: PAGE_SIZE },
    })
    const carts: { order?: { id: string } | null }[] = data

    for (const cart of carts) {
      if (!cart.order) {
        continue
      }

      try {
        const { result } = await linkOrderToCompanyWorkflow(container).run({
          input: { order_id: cart.order.id },
        })
        linked += result.company_id ? 1 : 0
      } catch (error) {
        logger.error(
          `[company:reconcile-orders] Failed to link order ${cart.order.id}`,
          error instanceof Error ? error : new Error(String(error))
        )
      }
    }

    if (carts.length < PAGE_SIZE) {
      break
    }
  }

  logger.info(`[company:reconcile-orders] Linked ${linked} orders`)
}

export const config = {
  name: "reconcile-order-companies",
  schedule: "0 3 * * *",
}
