import { Skeleton } from "@medusajs/ui"

export const DataTableRowSkeleton = ({ rowCount }: { rowCount: number }) => (
  <div className="border-y">
    {Array.from({ length: rowCount }, (_, index) => (
      <div key={index} className="border-b px-4 py-3">
        <Skeleton className="h-5 w-full" />
      </div>
    ))}
  </div>
)
