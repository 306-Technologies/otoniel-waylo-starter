import { createWorkflow, transform, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { ActionInput } from "../../automation/actions"
import type { AutomationConditions } from "../../automation/types"
import { replaceAutomationActionsStep } from "../shared-steps/replace-automation-actions"
import { validateAutomationStep } from "../shared-steps/validate-automation"
import { createAutomationStep } from "./steps/create-automation"

export type CreateAutomationWorkflowInput = {
  name: string
  description?: string | null
  event: string
  is_active?: boolean
  conditions?: AutomationConditions | null
  actions: ActionInput[]
}

// Creates an automation and its actions. Returns each new webhook action's
// signing secret, the only time it is shown.
export const createAutomationWorkflow = createWorkflow(
  "create-automation",
  function (input: CreateAutomationWorkflowInput) {
    const validated = validateAutomationStep(
      transform({ input }, ({ input }) => ({ event: input.event, is_active: input.is_active, conditions: input.conditions, actions: input.actions }))
    )
    const automation = createAutomationStep(input)
    const secrets = replaceAutomationActionsStep(
      transform({ automation, validated }, ({ automation, validated }) => ({
        automation_id: automation.id,
        actions: validated.actions ?? [],
      }))
    )

    return new WorkflowResponse(
      transform({ automation, secrets }, ({ automation, secrets }) => ({ id: automation.id, secrets }))
    )
  }
)
