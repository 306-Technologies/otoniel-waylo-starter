import { createWorkflow, transform, when, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { batchInventoryItemLevelsWorkflow } from "@medusajs/medusa/core-flows"
import type { SyncOutcome } from "../../data-sync/types"
import { planInventoryLevelSyncStep, type SyncInventoryLevelInput } from "./steps/plan-inventory-level-sync"

// Sets a synced variant's sellable quantity per stock location. Reserved quantities are never touched, so
// open orders keep their reservations (ADR 0025).
export const syncInventoryLevelWorkflow = createWorkflow("sync-inventory-level", function (input: SyncInventoryLevelInput) {
  const plan = planInventoryLevelSyncStep(input)

  when("write-synced-inventory-levels", { plan }, ({ plan }) => plan.create.length + plan.update.length > 0).then(() => {
    batchInventoryItemLevelsWorkflow.runAsStep({
      input: transform({ plan }, ({ plan }) => ({ create: plan.create, update: plan.update, delete: [] })),
    })
  })

  return new WorkflowResponse(
    transform(
      { plan },
      ({ plan }): SyncOutcome => ({
        status: plan.create.length ? "created" : plan.update.length ? "updated" : "unchanged",
        id: plan.inventory_item_id,
      }),
    ),
  )
})
