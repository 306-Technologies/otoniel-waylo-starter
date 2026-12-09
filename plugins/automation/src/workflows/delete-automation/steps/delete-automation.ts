import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export const deleteAutomationStep = createStep(
  "delete-automation",
  async (input: { id: string }, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [automation] = await service.listAutomations({ id: input.id }, { select: ["id"] })
    if (!automation) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Automation with id ${input.id} was not found`)
    }
    await service.softDeleteAutomations(automation.id)
    return new StepResponse({ id: automation.id }, automation.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).restoreAutomations(id)
  }
)
