import type { ILockingModule } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  NET_TERMS_LOCK_EXPIRE_SECONDS,
  NET_TERMS_LOCK_TIMEOUT_SECONDS,
  netTermsLockKey,
} from "../../../credit/lock"
import { readNetTermsOrders } from "../../../credit/get-company-balance"
import { isSettled } from "../../../credit/net-terms-balance"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

type Previous = { id: string; settled_at: Date | null }[]

// Marks each recorded order settled when nothing is left to pay, and
// unsettled when a change leaves it owing again. Reads and writes under the
// company's credit lock, so two syncs of one order can't settle it from a
// stale read, and checkout never sees a half-done sync.
export const updateNetTermsSettlementStep = createStep(
  "update-net-terms-settlement",
  async (input: { order_ids: string[] }, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const locking = container.resolve<ILockingModule>(Modules.LOCKING)
    const found = input.order_ids.length
      ? await companies.listNetTermsOrders(
          { order_id: input.order_ids },
          { select: ["company_id"] }
        )
      : []
    const companyIds = [...new Set(found.map((row) => row.company_id))]
    const previous: Previous = []

    for (const companyId of companyIds) {
      await locking.execute(
        netTermsLockKey(companyId),
        async () => {
          const recorded = await companies.listNetTermsOrders(
            { order_id: input.order_ids, company_id: companyId },
            { select: ["id", "order_id", "due_at", "settled_at"] }
          )
          const orders = await readNetTermsOrders(container, recorded)
          const settledIds = new Set(
            orders.filter(isSettled).map((order) => order.order_id)
          )
          const now = new Date()
          const changes = recorded
            .map((row) => ({
              row,
              settled_at: settledIds.has(row.order_id)
                ? (row.settled_at ?? now)
                : null,
            }))
            .filter(
              ({ row, settled_at }) =>
                (row.settled_at === null) !== (settled_at === null)
            )

          if (changes.length) {
            await companies.updateNetTermsOrders(
              changes.map(({ row, settled_at }) => ({ id: row.id, settled_at }))
            )
            previous.push(
              ...changes.map(({ row }) => ({
                id: row.id,
                settled_at: row.settled_at,
              }))
            )
          }
        },
        {
          timeout: NET_TERMS_LOCK_TIMEOUT_SECONDS,
          expire: NET_TERMS_LOCK_EXPIRE_SECONDS,
        }
      )
    }

    return new StepResponse(previous.length, previous)
  },
  async (previous, { container }) => {
    if (!previous?.length) {
      return
    }
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.updateNetTermsOrders(previous)
  }
)
