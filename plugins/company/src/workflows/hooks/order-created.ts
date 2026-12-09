import type { ILockingModule, MedusaContainer } from "@medusajs/framework/types"
import { MedusaError, Modules } from "@medusajs/framework/utils"
import { StepResponse } from "@medusajs/framework/workflows-sdk"
import { completeCartWorkflow } from "@medusajs/medusa/core-flows"
import { getCompanyBalance } from "../../credit/get-company-balance"
import { getCompanyNetTerms } from "../../credit/get-company-net-terms"
import {
  NET_TERMS_LOCK_EXPIRE_SECONDS,
  NET_TERMS_LOCK_TIMEOUT_SECONDS,
  netTermsLockKey,
} from "../../credit/lock"
import { evaluateNetTerms } from "../../credit/net-terms-balance"
import { canPayByInvoice } from "../../credit/pay-by-invoice"
import { planNetTermsOrder } from "../../credit/plan-net-terms-order"
import { netTermsError, netTermsRequiredError } from "../../errors"
import { COMPANY_MODULE } from "../../modules/company"
import type CompanyModuleService from "../../modules/company/service"

type HookContext = { container: MedusaContainer }
type OrderCreatedHooks = {
  orderCreated: (
    invoke: (
      input: { order_id: string; cart_id: string },
      context: HookContext
    ) => Promise<StepResponse<string | null, string | null>>,
    compensate: (id: string | null, context: HookContext) => Promise<void>
  ) => void
}

// Medusa 2.22 runs `orderCreated` but leaves it out of the workflow's types.
// Fail at boot if an upgrade drops it, or credit limits would stop holding.
function hasOrderCreatedHook(hooks: object): hooks is OrderCreatedHooks {
  return "orderCreated" in hooks && typeof hooks.orderCreated === "function"
}

const hooks: object = completeCartWorkflow.hooks
if (!hasOrderCreatedHook(hooks)) {
  throw new MedusaError(
    MedusaError.Types.UNEXPECTED_STATE,
    "completeCartWorkflow no longer has an orderCreated hook"
  )
}

// Records an invoice order's due date as part of checkout, and re-checks the
// company's credit with it, one checkout per company at a time. The validate
// hook can't stop two carts completing at once: neither order exists yet.
// Throwing here rolls back the order and cancels its authorization. The
// default lock provider is in-process; several instances need Redis locking.
hooks.orderCreated(
  async ({ order_id }, { container }) => {
    const { plan, company_missing } = await planNetTermsOrder(
      container,
      order_id
    )
    if (company_missing) {
      throw netTermsRequiredError()
    }
    if (!plan) {
      return new StepResponse(null, null)
    }

    const locking = container.resolve<ILockingModule>(Modules.LOCKING)
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)

    const id = await locking.execute(
      netTermsLockKey(plan.company_id),
      async () => {
        const credit = await getCompanyNetTerms(container, plan.company_id)
        if (!credit || !canPayByInvoice(credit)) {
          throw netTermsRequiredError()
        }
        const balance = await getCompanyBalance(
          container,
          plan.company_id,
          credit
        )
        const breach = evaluateNetTerms(balance, {
          total: plan.total,
          currency_code: plan.currency_code,
        })
        if (breach) {
          throw netTermsError(breach)
        }

        const created = await companies.createNetTermsOrders({
          order_id: plan.order_id,
          company_id: plan.company_id,
          terms_days: plan.terms_days,
          due_at: plan.due_at,
        })
        return created.id
      },
      {
        timeout: NET_TERMS_LOCK_TIMEOUT_SECONDS,
        expire: NET_TERMS_LOCK_EXPIRE_SECONDS,
      }
    )

    return new StepResponse(id, id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteNetTermsOrders(id)
  }
)
