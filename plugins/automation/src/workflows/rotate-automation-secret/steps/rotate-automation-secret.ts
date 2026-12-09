import { MedusaError } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { generateWebhookSecret } from "../../../automation/signature"
import { AUTOMATION_MODULE } from "../../../modules/automation"
import type AutomationModuleService from "../../../modules/automation/service"

export type RotateAutomationSecretStepInput = { automation_id: string; action_id: string }

export const rotateAutomationSecretStep = createStep(
  "rotate-automation-secret",
  async (input: RotateAutomationSecretStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const [action] = await service.listAutomationActions({
      id: input.action_id,
      automation_id: input.automation_id,
    })
    if (!action) {
      throw new MedusaError(MedusaError.Types.NOT_FOUND, `Action with id ${input.action_id} was not found`)
    }
    if (action.type !== "webhook") {
      throw new MedusaError(MedusaError.Types.INVALID_DATA, "Only webhook actions have a signing secret.")
    }
    const secret = generateWebhookSecret()
    await service.updateAutomationActions({ id: action.id, secret })
    return new StepResponse({ action_id: action.id, secret }, { id: action.id, secret: action.secret })
  },
  async (previous, { container }) => {
    if (!previous) {
      return
    }
    await container.resolve<AutomationModuleService>(AUTOMATION_MODULE).updateAutomationActions(previous)
  }
)
