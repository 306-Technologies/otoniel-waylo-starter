import type { Logger } from "@medusajs/framework/types"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import type { B2BSettings } from "@waylo-commerce/types"
import { B2B_SETTINGS_MODULE } from "../../../modules/b2b-settings"
import type B2BSettingsModuleService from "../../../modules/b2b-settings/service"

export type UpsertB2BSettingsInput = {
  settings: Partial<B2BSettings>
  actor_id?: string
}

type PreviousRow = {
  id: string
  key: string
  value: B2BSettings[keyof B2BSettings]
  updated_by: string | null
}

export type B2BSettingsWriter = Pick<
  B2BSettingsModuleService,
  "listB2BSettings" | "updateB2BSettings" | "createB2BSettings"
>

// Medusa doesn't compensate the step that threw, so a failed create puts
// back the rows this call already updated before the error goes up.
export async function writeB2BSettings(
  service: B2BSettingsWriter,
  { settings, actor_id }: UpsertB2BSettingsInput,
  logger?: Pick<Logger, "error">
): Promise<{ keys: string[]; previous: PreviousRow[]; created_ids: string[] }> {
  const keys = Object.keys(settings)
  const previous: PreviousRow[] = await service.listB2BSettings(
    { key: keys },
    { select: ["id", "key", "value", "updated_by"] }
  )
  const existing = new Map(previous.map((row) => [row.key, row]))
  const entries = Object.entries(settings)

  await service.updateB2BSettings(
    entries
      .filter(([key]) => existing.has(key))
      .map(([key, value]) => ({
        id: existing.get(key)?.id,
        value,
        updated_by: actor_id ?? null,
      }))
  )

  try {
    const created = await service.createB2BSettings(
      entries
        .filter(([key]) => !existing.has(key))
        .map(([key, value]) => ({ key, value, updated_by: actor_id ?? null }))
    )
    return { keys, previous, created_ids: created.map((row) => row.id) }
  } catch (error) {
    if (previous.length) {
      try {
        await service.updateB2BSettings(
          previous.map((row) => ({ id: row.id, value: row.value, updated_by: row.updated_by }))
        )
      } catch (restoreError) {
        logger?.error(
          `[b2b-settings] Couldn't restore ${previous.map((row) => row.key).join(", ")} after a failed update`,
          restoreError instanceof Error ? restoreError : undefined
        )
      }
    }
    throw error
  }
}

export const upsertB2BSettingsStep = createStep(
  "upsert-b2b-settings",
  async (input: UpsertB2BSettingsInput, { container }) => {
    const { keys, previous, created_ids } = await writeB2BSettings(
      container.resolve<B2BSettingsModuleService>(B2B_SETTINGS_MODULE),
      input,
      container.resolve(ContainerRegistrationKeys.LOGGER)
    )

    return new StepResponse(keys, { previous, created_ids })
  },
  async (undo, { container }) => {
    if (!undo) {
      return
    }

    const service = container.resolve<B2BSettingsModuleService>(B2B_SETTINGS_MODULE)
    if (undo.created_ids.length) {
      await service.deleteB2BSettings(undo.created_ids)
    }
    if (undo.previous.length) {
      await service.updateB2BSettings(
        undo.previous.map((row) => ({ id: row.id, value: row.value, updated_by: row.updated_by }))
      )
    }
  }
)
