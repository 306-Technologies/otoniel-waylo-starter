import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { SpendingPeriod } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type UpsertSpendingLimitStepInput = {
  employee_id: string
  amount: number
  currency_code: string
  period: SpendingPeriod | null
}

type Compensation =
  | { created_id: string }
  | { previous: { id: string; amount: number; period: SpendingPeriod | null } }

export const upsertSpendingLimitStep = createStep(
  "upsert-spending-limit",
  async (input: UpsertSpendingLimitStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const [existing] = await companies.listSpendingLimits(
      { employee: { id: input.employee_id }, currency_code: input.currency_code },
      { select: ["id", "amount", "period"], take: 1 }
    )

    if (existing) {
      const updated = await companies.updateSpendingLimits({
        id: existing.id,
        amount: input.amount,
        period: input.period,
      })

      return new StepResponse<typeof updated, Compensation>(updated, {
        previous: {
          id: existing.id,
          amount: Number(existing.amount),
          period: existing.period,
        },
      })
    }

    const created = await companies.createSpendingLimits({
      employee_id: input.employee_id,
      amount: input.amount,
      currency_code: input.currency_code,
      period: input.period,
    })

    return new StepResponse<typeof created, Compensation>(created, {
      created_id: created.id,
    })
  },
  async (compensation, { container }) => {
    if (!compensation) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)

    if ("created_id" in compensation) {
      await companies.deleteSpendingLimits(compensation.created_id)
      return
    }

    await companies.updateSpendingLimits(compensation.previous)
  }
)
