import { toast } from "@medusajs/ui"
import { ConfigurableDataTable } from "@waylo-commerce/admin-ui"
import { useMemo } from "react"
import { useRetryCmsSyncItem } from "../mutations"
import { createCmsSyncItemsTableAdapter } from "../tables/cms-sync-items-table-adapter"

export const CmsSyncItemsSection = () => {
  const { mutateAsync: retryItem } = useRetryCmsSyncItem()

  const adapter = useMemo(
    () =>
      createCmsSyncItemsTableAdapter(async (id) => {
        try {
          const { item } = await retryItem(id)
          if (item.status === "synced") {
            toast.success("Synced")
          } else if (item.status === "pending") {
            // Queued, and the job sends it: another send held the record, or it changed again.
            toast.info("Queued to send")
          } else {
            toast.error(item.last_error ?? "Retry failed")
          }
        } catch (error) {
          toast.error(
            error instanceof Error ? error.message : "Couldn't retry record",
          )
        }
      }),
    [retryItem],
  )

  return (
    <ConfigurableDataTable
      adapter={adapter}
      heading="Records"
      layout="auto"
    />
  )
}
