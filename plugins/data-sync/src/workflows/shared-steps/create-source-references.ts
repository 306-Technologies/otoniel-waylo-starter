import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { dataSyncService } from "../../data-sync/source-references"
import type { SourceReferenceInput } from "../../data-sync/types"

// A concurrent sync of the same new source ID fails here on the unique index, and the item's earlier steps are undone.
export const createSourceReferencesStep = createStep(
  "create-source-references",
  async (refs: SourceReferenceInput[], { container }) => {
    if (!refs.length) {
      return new StepResponse<undefined, string[]>(undefined, [])
    }
    const syncedAt = new Date()
    const created = await dataSyncService(container).createSourceReferences(refs.map((ref) => ({ ...ref, synced_at: syncedAt })))
    return new StepResponse<undefined, string[]>(undefined, created.map(({ id }) => id))
  },
  async (ids, { container }) => {
    if (!ids?.length) return
    await dataSyncService(container).deleteSourceReferences(ids)
  },
)
