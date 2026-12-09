import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { dataSyncService } from "../../data-sync/source-references"
import type { ReferencePlan, ReferenceUpdate } from "./plan-source-references"

export const updateSourceReferencesStep = createStep(
  "update-source-references",
  async (updates: ReferencePlan["update"], { container }) => {
    if (!updates.length) {
      return new StepResponse<undefined, ReferenceUpdate[]>(undefined, [])
    }
    const syncedAt = new Date()
    await dataSyncService(container).updateSourceReferences(
      updates.map(({ id, entity_id, content_hash }) => ({ id, entity_id, content_hash, synced_at: syncedAt })),
    )
    return new StepResponse<undefined, ReferenceUpdate[]>(undefined, updates.map(({ previous }) => previous))
  },
  async (previous, { container }) => {
    if (!previous?.length) return
    await dataSyncService(container).updateSourceReferences(previous)
  },
)
