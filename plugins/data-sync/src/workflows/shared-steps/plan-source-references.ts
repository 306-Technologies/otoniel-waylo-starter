import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { findReferences } from "../../data-sync/source-references"
import type { SourceReferenceInput } from "../../data-sync/types"

export type ReferenceUpdate = { id: string; entity_id: string; content_hash: string }

export type ReferencePlan = {
  create: SourceReferenceInput[]
  update: (ReferenceUpdate & { previous: ReferenceUpdate })[]
}

export const planSourceReferencesStep = createStep(
  "plan-source-references",
  async (refs: SourceReferenceInput[], { container }) => {
    const plan: ReferencePlan = { create: [], update: [] }
    const groups = new Map<string, SourceReferenceInput[]>()
    for (const ref of refs) {
      const key = `${ref.entity_type}\u0000${ref.source_system}`
      groups.set(key, [...(groups.get(key) ?? []), ref])
    }
    for (const group of groups.values()) {
      const { entity_type, source_system } = group[0]
      const existing = await findReferences(container, entity_type, source_system, group.map(({ source_id }) => source_id))
      for (const ref of group) {
        const row = existing.get(ref.source_id)
        if (!row) {
          plan.create.push(ref)
        } else if (row.entity_id !== ref.entity_id || row.content_hash !== ref.content_hash) {
          plan.update.push({
            id: row.id,
            entity_id: ref.entity_id,
            content_hash: ref.content_hash,
            previous: { id: row.id, entity_id: row.entity_id, content_hash: row.content_hash },
          })
        }
      }
    }
    return new StepResponse(plan)
  },
)
