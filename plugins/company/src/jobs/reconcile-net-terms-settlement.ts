import type { MedusaContainer } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { COMPANY_MODULE } from "../modules/company"
import type CompanyModuleService from "../modules/company/service"
import { syncNetTermsSettlementWorkflow } from "../workflows/sync-net-terms-settlement"

const PAGE_SIZE = 200

// Safety net for the settlement subscribers: re-checks every settled
// net-terms order, so a change no event announces (a canceled claim or
// exchange) can't keep an order that owes money out of the balance for more
// than a day. Turn off with COMPANY_NET_TERMS_RECONCILE=false.
export default async function reconcileNetTermsSettlement(
  container: MedusaContainer
) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)

  if (process.env.COMPANY_NET_TERMS_RECONCILE === "false") {
    logger.info("[company:reconcile-net-terms] Skipped, turned off by env")
    return
  }

  const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
  let changed = 0

  // Paged by id, not offset: reopening orders takes them out of the filter.
  let lastId = ""
  for (;;) {
    const rows = await companies.listNetTermsOrders(
      { settled_at: { $ne: null }, id: { $gt: lastId } },
      { select: ["id", "order_id"], order: { id: "ASC" }, take: PAGE_SIZE }
    )
    if (!rows.length) {
      break
    }
    lastId = rows[rows.length - 1].id

    try {
      const { result } = await syncNetTermsSettlementWorkflow(container).run({
        input: { order_ids: rows.map((row) => row.order_id) },
      })
      changed += result
    } catch (error) {
      logger.error(
        "[company:reconcile-net-terms] Failed to sync a page of orders",
        error instanceof Error ? error : new Error(String(error))
      )
    }

    if (rows.length < PAGE_SIZE) {
      break
    }
  }

  logger.info(`[company:reconcile-net-terms] Reopened ${changed} orders`)
}

export const config = {
  name: "company-reconcile-net-terms-settlement",
  schedule: "30 3 * * *",
}
