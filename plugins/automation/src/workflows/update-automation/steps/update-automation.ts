import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { AutomationConditions } from "../../../automation/types"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type UpdateAutomationStepInput = {
  id: string
  name?: string
  description?: string | null
  event?: string
  is_active?: boolean
  conditions?: AutomationConditions | null
}

export const updateAutomationStep = createStep(
  "update-automation",
  async (input: UpdateAutomationStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [current] = await service.listAutomations({ id: input.id })
    if (!current) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Automation with id ${input.id} was not found`)
    }
    const { id, ...changes } = input
    const resumed =
      input.is_active === true && !current.is_active
        ? { consecutive_failures: 0, paused_at: null, paused_reason: null }
        : {}
    const fields = {
      ...Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined)),
      ...resumed,
    }
    if (Object.keys(fields).length) {
      await service.updateAutomations({ id, ...fields })
    }
    const before: Record<string, unknown> = {
      name: current.name,
      description: current.description,
      event: current.event,
      is_active: current.is_active,
      conditions: current.conditions,
      consecutive_failures: current.consecutive_failures,
      paused_at: current.paused_at,
      paused_reason: current.paused_reason,
    }
    const previous = Object.fromEntries(Object.keys(fields).map((key) => [key, before[key]]))
    const resumedFromPauseAt = "paused_at" in resumed && current.paused_at ? new Date(current.paused_at).toISOString() : null
    return new StepResponse(
      { id, resumed_from_pause_at: resumedFromPauseAt },
      Object.keys(previous).length ? { id, ...previous } : undefined
    )
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).updateAutomations(previous)
  }
)
