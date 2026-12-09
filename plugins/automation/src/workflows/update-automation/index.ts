import { acquireLockStep, releaseLockStep } from "@medusajs/medusa/core-flows"
import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import type { ActionInput } from "../../automation/actions"
import type { AutomationConditions } from "../../automation/types"
import { replaceAutomationActionsStep } from "../shared-steps/replace-automation-actions"
import { validateAutomationStep } from "../shared-steps/validate-automation"
import { requeuePausedDeliveriesStep } from "./steps/requeue-paused-deliveries"
import { updateAutomationStep } from "./steps/update-automation"

export type UpdateAutomationWorkflowInput = {
  id: string
  name?: string
  description?: string | null
  event?: string
  is_active?: boolean
  conditions?: AutomationConditions | null
  actions?: ActionInput[]
}

// Changes an automation's settings and, when `actions` is sent, replaces its
// actions. Kept actions keep their secret; new webhook actions get one. The
// lock stops two saves from merging their action lists.
export const updateAutomationWorkflow = createWorkflow(
  "update-automation",
  function (input: UpdateAutomationWorkflowInput) {
    const key = transform({ input }, ({ input }) => `automation:${input.id}`)
    acquireLockStep({ key, timeout: 15, ttl: 60 })
    const validated = validateAutomationStep(
      transform({ input }, ({ input }) => ({
        id: input.id,
        event: input.event,
        is_active: input.is_active,
        conditions: input.conditions,
        actions: input.actions,
      }))
    )
    const updated = updateAutomationStep(
      transform({ input }, ({ input }) => ({
        id: input.id,
        name: input.name,
        description: input.description,
        event: input.event,
        is_active: input.is_active,
        conditions: input.conditions,
      }))
    )
    const replaced = when("actions-sent", { validated }, ({ validated }) => !!validated.actions).then(() =>
      replaceAutomationActionsStep(
        transform({ input, validated }, ({ input, validated }) => ({
          automation_id: input.id,
          actions: validated.actions ?? [],
        }))
      )
    )

    when("resumed-from-pause", { updated }, ({ updated }) => !!updated.resumed_from_pause_at).then(() => {
      requeuePausedDeliveriesStep(
        transform({ updated }, ({ updated }) => ({
          automation_id: updated.id,
          paused_at: updated.resumed_from_pause_at ?? "",
        }))
      )
    })

    releaseLockStep({ key })

    return new WorkflowResponse(
      transform({ input, replaced }, ({ input, replaced }) => ({ id: input.id, secrets: replaced ?? [] }))
    )
  }
)
