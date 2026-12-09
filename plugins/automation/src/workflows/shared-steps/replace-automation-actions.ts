import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { generateWebhookSecret } from "../../automation/signature"
import type { AutomationActionType, StoredActionConfig } from "../../automation/types"
import { AUTOMATION_MODULE } from "../../modules/automation"
import type AutomationModuleService from "../../modules/automation/service"
import type { ValidatedAction } from "./validate-automation"

export type ReplaceAutomationActionsStepInput = {
  automation_id: string
  actions: ValidatedAction[]
}

type StoredAction = {
  id: string
  type: AutomationActionType
  config: StoredActionConfig
  secret: string | null
  position: number
}

export type NewSecret = { action_id: string; secret: string }

async function currentActions(service: AutomationModuleService, automationId: string): Promise<StoredAction[]> {
  const rows = await service.listAutomationActions({ automation_id: automationId })
  return rows.map(({ id, type, config, secret, position }) => ({ id, type, config, secret, position }))
}

// Creates new actions (webhooks get a signing secret), updates kept ones and
// removes the rest, undoing what it did if a later write fails.
export const replaceAutomationActionsStep = createStep(
  "replace-automation-actions",
  async (input: ReplaceAutomationActionsStepInput, { container }) => {
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    const previous = await currentActions(service, input.automation_id)
    const keptIds = input.actions.flatMap((action) => (action.id ? [action.id] : []))

    const secrets: NewSecret[] = []
    const fresh = input.actions.flatMap((action, position) =>
      action.id
        ? []
        : [{
            automation_id: input.automation_id,
            type: action.type,
            config: action.config,
            secret: action.type === "webhook" ? generateWebhookSecret() : null,
            position,
          }]
    )
    const created = fresh.length ? await service.createAutomationActions(fresh) : []
    try {
      const kept = input.actions.flatMap((action, position) =>
        action.id ? [{ id: action.id, config: action.config, position }] : []
      )
      if (kept.length) {
        await service.updateAutomationActions(kept)
      }
      const dropped = previous.filter((row) => !keptIds.includes(row.id)).map((row) => row.id)
      if (dropped.length) {
        await service.deleteAutomationActions(dropped)
      }
    } catch (error) {
      if (created.length) {
        await service.deleteAutomationActions(created.map((row) => row.id))
      }
      const restore = previous.filter((row) => keptIds.includes(row.id))
      if (restore.length) {
        await service.updateAutomationActions(restore.map(({ id, config, position }) => ({ id, config, position })))
      }
      throw error
    }

    for (const row of created) {
      if (row.secret) {
        secrets.push({ action_id: row.id, secret: row.secret })
      }
    }
    return new StepResponse(secrets, {
      automation_id: input.automation_id,
      previous,
      created_ids: created.map((row) => row.id),
    })
  },
  async (undo, { container }) => {
    if (!undo) {
      return
    }
    const service = container.resolve<AutomationModuleService>(AUTOMATION_MODULE)
    if (undo.created_ids.length) {
      await service.deleteAutomationActions(undo.created_ids)
    }
    const remaining = (await service.listAutomationActions({ automation_id: undo.automation_id })).map((row) => row.id)
    const missing = undo.previous.filter((row) => !remaining.includes(row.id))
    if (missing.length) {
      await service.createAutomationActions(missing.map((row) => ({ ...row, automation_id: undo.automation_id })))
    }
    const kept = undo.previous.filter((row) => remaining.includes(row.id))
    if (kept.length) {
      await service.updateAutomationActions(kept.map(({ id, config, position }) => ({ id, config, position })))
    }
  }
)
