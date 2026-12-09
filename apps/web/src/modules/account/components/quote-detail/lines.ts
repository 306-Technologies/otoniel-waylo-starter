import type { AdminOrderPreview } from "@medusajs/types"

export type PreviewLine = AdminOrderPreview["items"][number]

/** How the seller's edit changed a line: added, removed, or changed. */
export const lineChange = (line: PreviewLine) => {
  const update = line.actions?.find((action) => action.action === "ITEM_UPDATE")
  if (line.actions?.some((action) => action.action === "ITEM_ADD"))
    return "added"
  if (update && line.quantity === line.detail.fulfilled_quantity)
    return "removed"
  return update ? "changed" : null
}

export const lineOptions = (line: PreviewLine) =>
  line.variant_title ??
  line.variant?.options?.map((option) => option.value).join(" · ")
