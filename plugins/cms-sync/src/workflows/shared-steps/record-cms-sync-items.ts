import { createStep, StepResponse } from "@medusajs/framework/workflows-sdk"
import {
  recordItems,
  undoRecordItems,
  type ItemKey,
  type RecordedItems,
} from "../../cms-sync/record-items"
import { CMS_SYNC_MODULE } from "../../modules/cms-sync"
import type CmsSyncModuleService from "../../modules/cms-sync/service"

type Compensation = Omit<RecordedItems, "item_ids">

// Queues records: one item each, reset to pending (newest change wins). Compensation deletes the
// items it created and puts reset ones back, except those a newer change has reset since.
export const recordCmsSyncItemsStep = createStep(
  "record-cms-sync-items",
  async (input: { items: ItemKey[] }, { container }) => {
    const service = container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE)
    const { item_ids, ...compensation } = await recordItems(
      service,
      input.items,
    )
    return new StepResponse<{ item_ids: string[] }, Compensation>(
      { item_ids },
      compensation,
    )
  },
  async (compensation, { container }) => {
    if (!compensation) return
    await undoRecordItems(
      container.resolve<CmsSyncModuleService>(CMS_SYNC_MODULE),
      compensation,
    )
  },
)
