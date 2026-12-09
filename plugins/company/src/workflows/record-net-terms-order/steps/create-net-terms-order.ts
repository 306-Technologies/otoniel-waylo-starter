import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"
import type { NetTermsOrderPlan } from "../../../credit/plan-net-terms-order"

// Writes the plan from resolveNetTermsOrderStep. Nothing to write is a no-op.
export const createNetTermsOrderStep = createStep(
  "create-net-terms-order",
  async (plan: NetTermsOrderPlan, { container }) => {
    if (!plan) {
      return new StepResponse(null)
    }
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const created = await companies.createNetTermsOrders({
      order_id: plan.order_id,
      company_id: plan.company_id,
      terms_days: plan.terms_days,
      due_at: plan.due_at,
    })

    return new StepResponse(created, created.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteNetTermsOrders(id)
  }
)
