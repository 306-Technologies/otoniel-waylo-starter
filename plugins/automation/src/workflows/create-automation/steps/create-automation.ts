import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { AutomationConditions } from "../../../automation/types"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type CreateAutomationStepInput = {
  name: string
  description?: string | null
  event: string
  is_active?: boolean
  conditions?: AutomationConditions | null
}

export const createAutomationStep = createStep(
  "create-automation",
  async (input: CreateAutomationStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const automation = await service.createAutomations({
      name: input.name,
      description: input.description ?? null,
      event: input.event,
      is_active: input.is_active ?? true,
      conditions: input.conditions ?? null,
    })
    return new StepResponse({ id: automation.id }, automation.id)
  },
  async (id, { container }) => {
    if (!id) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).deleteAutomations(id)
  }
)
