import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import { contentHash } from "../../../data-sync/content-hash"
import { findReferences } from "../../../data-sync/source-references"
import type { SyncCustomerGroupItem } from "../../../schemas/data-sync/sync-customer-groups.schema"

export type SyncCustomerGroupInput = { source_system: string; item: SyncCustomerGroupItem }

export type CustomerGroupSyncPlan = {
  action: "create" | "update" | "unchanged"
  customer_group_id: string | null
  content_hash: string
}

export const planCustomerGroupSyncStep = createStep(
  "plan-customer-group-sync",
  async ({ source_system, item }: SyncCustomerGroupInput, { container }) => {
    const hash = contentHash(item)
    const ref = (await findReferences(container, "customer_group", source_system, [item.source_id])).get(item.source_id)
    let existingId: string | null = null
    if (ref) {
      const { data } = await container.resolve(ContainerRegistrationKeys.QUERY).graph({
        entity: "customer_group",
        fields: ["id"],
        filters: { id: ref.entity_id },
      })
      const rows: { id: string }[] = data
      existingId = rows[0]?.id ?? null
    }
    const plan: CustomerGroupSyncPlan = {
      action: !existingId ? "create" : ref?.content_hash === hash ? "unchanged" : "update",
      customer_group_id: existingId,
      content_hash: hash,
    }
    return new StepResponse(plan)
  },
)
