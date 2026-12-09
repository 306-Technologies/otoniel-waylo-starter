import type { QuotePreviewItem } from "./types"

export function itemChanges(item: QuotePreviewItem) {
  const addAction = item.actions?.find((action) => action.action === "ITEM_ADD")
  const updateAction = item.actions?.find(
    (action) => action.action === "ITEM_UPDATE"
  )

  return {
    addAction,
    updateAction,
    isAdded: Boolean(addAction),
    isRemoved: Boolean(updateAction) && Number(item.quantity) === 0,
    isUpdated: Boolean(updateAction),
  }
}
