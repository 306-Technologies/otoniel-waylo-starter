import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { conditionProblems, resolveActionConfig, type ActionInput } from "../../automation/actions"
import type { AutomationConditions, StoredActionConfig } from "../../automation/types"
import { allowPrivateUrls } from "../../automation/url-guard"
import { AUTOMATION_MODULE } from "../../modules/automation"
import type AutomationModuleService from "../../modules/automation/service"

export type ValidateAutomationStepInput = {
  id?: string
  event?: string
  is_active?: boolean
  conditions?: AutomationConditions | null
  actions?: ActionInput[]
}

// One event fans out to every active automation, so this bounds the work a
// single event can cause.
export const MAX_ACTIVE_PER_EVENT = 20

export type ValidatedAction = ActionInput & { config: StoredActionConfig }

export type ValidateAutomationStepOutput = {
  actions: ValidatedAction[] | null
}

// Checks the event, the condition fields and every action before anything is
// written. On update, missing fields are read from the stored automation.
export const validateAutomationStep = createStep(
  "validate-automation",
  async (input: ValidateAutomationStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const existing = input.id
      ? (await service.listAutomations({ id: input.id }, { relations: ["actions"] }))[0]
      : undefined
    if (input.id && !existing) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Automation with id ${input.id} was not found`)
    }

    const event = input.event ?? existing?.event ?? ""
    const conditions = input.conditions !== undefined ? input.conditions : existing?.conditions ?? null
    const problems = conditionProblems(event, conditions)
    const isActive = input.is_active ?? existing?.is_active ?? true
    if (isActive) {
      const others = (await service.listAutomations({ event, is_active: true }, { select: ["id"] })).filter(
        (row) => row.id !== input.id
      )
      if (others.length >= MAX_ACTIVE_PER_EVENT) {
        problems.push(`An event can run at most ${MAX_ACTIVE_PER_EVENT} active automations. Pause or delete one first.`)
      }
    }

    let actions: ValidatedAction[] | null = null
    if (input.actions) {
      const stored = existing?.actions ?? []
      actions = []
      for (const action of input.actions) {
        const previous = action.id ? stored.find((row) => row.id === action.id) : undefined
        if (action.id && !previous) {
          problems.push(`Action ${action.id} isn't part of this automation.`)
          continue
        }
        const resolved = await resolveActionConfig(
          action,
          previous && { id: previous.id, type: previous.type, config: previous.config },
          { allowPrivate: allowPrivateUrls() }
        )
        if (resolved.ok) {
          actions.push({ ...action, config: resolved.config })
        } else {
          problems.push(resolved.reason)
        }
      }
    }

    if (problems.length) {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, problems.join(" "))
    }
    return new StepResponse<ValidateAutomationStepOutput>({ actions })
  }
)
