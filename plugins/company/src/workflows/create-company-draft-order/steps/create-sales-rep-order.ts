import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { COMPANY_MODULE } from "../../../modules/company"
import type CompanyModuleService from "../../../modules/company/service"

export const createSalesRepOrderStep = createStep(
  "create-sales-rep-order",
  async (
    input: { order_id: string; user_id: string; company_id: string },
    { container }
  ) => {
    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    const created = await companies.createSalesRepOrders(input)

    return new StepResponse(created, created.id)
  },
  async (recordId, { container }) => {
    if (!recordId) {
      return
    }

    const companies = container.resolve<CompanyModuleService>(COMPANY_MODULE)
    await companies.deleteSalesRepOrders(recordId)
  }
)
