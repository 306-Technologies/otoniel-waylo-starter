import { createDataTableColumnHelper, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { ImportStatusBadge } from "../components/status-badges"
import { guideFor } from "../platforms"
import type { Import } from "../types"

const summary = ({ status, counts }: Import): string => {
  if (status === "mapping") {
    return "Waiting for column mapping"
  }
  if (status === "previewed") {
    return `${counts.create} new, ${counts.update} to update, ${counts.error} can't import`
  }
  return `${counts.created} created, ${counts.updated} updated, ${counts.failed} failed`
}

const dateOrDash = (value: string | null) =>
  value ? formatDateAndTime(value) : "-"

const column = createDataTableColumnHelper<Import>()

// Ids match `adminImportColumns` in src/api/projections/import-columns.ts,
// so saved views can show, hide and reorder them.
export const createImportColumns = () => [
  column.accessor("filename", { header: "File" }),
  column.accessor("platform", {
    header: "From",
    cell: ({ getValue }) => guideFor(getValue()).label,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <ImportStatusBadge status={getValue()} />,
  }),
  column.accessor("counts", {
    header: "Products",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <Text size="small">{row.original.counts.total}</Text>
        <Text size="xsmall" className="text-ui-fg-subtle">
          {summary(row.original)}
        </Text>
      </div>
    ),
  }),
  column.accessor("created_at", {
    header: "Uploaded",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("currency_code", {
    header: "Currency",
    cell: ({ getValue }) => getValue().toUpperCase(),
  }),
  column.accessor("confirmed_at", {
    header: "Started",
    cell: ({ getValue }) => dateOrDash(getValue()),
  }),
  column.accessor("finished_at", {
    header: "Finished",
    cell: ({ getValue }) => dateOrDash(getValue()),
  }),
  column.accessor("last_error", {
    header: "Last error",
    // Plain text, truncated: the full message is in the import's details.
    cell: ({ getValue }) => {
      const error = getValue()
      return error ? (
        <Text
          size="xsmall"
          className="text-ui-fg-subtle max-w-[280px] truncate"
          title={error}
        >
          {error}
        </Text>
      ) : (
        "-"
      )
    },
  }),
]
