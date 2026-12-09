import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { CompanyCreditStatus } from "@waylo-commerce/types"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export type UpsertCompanyCreditStepInput = {
  company_id: string
  status: CompanyCreditStatus
  terms_days: number
  credit_limit: number | null
  currency_code: string
  credit_limit_sent: boolean
}

type CreditValues = {
  status: CompanyCreditStatus
  terms_days: number
  credit_limit: number | null
  currency_code: string | null
}

type Compensation =
  | { created_id: string }
  | { previous: CreditValues & { id: string } }

export const upsertCompanyCreditStep = createStep(
  "upsert-company-credit",
  async (input: UpsertCompanyCreditStepInput, { container }) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const [existing] = await companies.listCompanyCredits(
      { company: { id: input.company_id } },
      {
        select: ["id", "status", "terms_days", "credit_limit", "currency_code"],
        take: 1,
      }
    )
    if (
      existing?.credit_limit != null &&
      existing.currency_code !== input.currency_code &&
      !input.credit_limit_sent
    ) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "Send credit_limit when you change the currency, so the limit isn't read in the new currency."
      )
    }

    const values: CreditValues = {
      status: input.status,
      terms_days: input.terms_days,
      credit_limit: input.credit_limit,
      currency_code: input.currency_code,
    }

    if (existing) {
      const updated = await companies.updateCompanyCredits({
        id: existing.id,
        ...values,
      })

      return new StepResponse<typeof updated, Compensation>(updated, {
        previous: {
          id: existing.id,
          status: existing.status,
          terms_days: existing.terms_days,
          credit_limit:
            existing.credit_limit === null ? null : Number(existing.credit_limit),
          currency_code: existing.currency_code,
        },
      })
    }

    const created = await companies.createCompanyCredits({
      company_id: input.company_id,
      ...values,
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
      await companies.deleteCompanyCredits(compensation.created_id)
      return
    }

    await companies.updateCompanyCredits(compensation.previous)
  }
)
