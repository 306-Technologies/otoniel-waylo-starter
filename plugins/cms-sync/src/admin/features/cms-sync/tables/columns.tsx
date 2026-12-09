import { ActionMenu } from "@medusajs/dashboard/components"
import { ArrowPath } from "@medusajs/icons"
import { Badge, createDataTableColumnHelper, Text } from "@medusajs/ui"
import type { TableColumnDef } from "@waylo-commerce/admin-ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { Link } from "react-router-dom"
import { ENTITY_LABELS, ITEM_STATUS_LABELS, recordPath } from "../labels"
import type { CmsSyncItem } from "../types"

const dateOrDash = (value: string | null) =>
  value ? formatDateAndTime(value) : "-"

const column = createDataTableColumnHelper<CmsSyncItem>()

// Ids match `adminCmsSyncItemColumns` in src/api/projections/cms-sync-item-columns.ts,
// so saved views can show, hide and reorder them.
export const createCmsSyncItemColumns = () => [
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => (
      <Badge size="2xsmall" color={ITEM_STATUS_LABELS[getValue()].color}>
        {ITEM_STATUS_LABELS[getValue()].label}
      </Badge>
    ),
  }),
  column.display({
    id: "record",
    header: "Record",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <Text size="small">{ENTITY_LABELS[row.original.entity]}</Text>
        <Link
          to={recordPath(row.original.entity, row.original.medusa_id)}
          className="text-ui-fg-interactive txt-compact-xsmall"
        >
          {row.original.medusa_id}
        </Link>
      </div>
    ),
  }),
  column.accessor("attempts", { header: "Attempts" }),
  column.accessor("last_error", {
    header: "Last error",
    // Plain text: the message can quote the CMS's own error.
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
  column.accessor("requested_at", {
    header: "Changed",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <Text size="small">{formatDateAndTime(row.original.requested_at)}</Text>
        {row.original.status === "retrying" && row.original.next_attempt_at && (
          <Text size="xsmall" className="text-ui-fg-subtle">
            Next try {formatDateAndTime(row.original.next_attempt_at, false)}
          </Text>
        )}
      </div>
    ),
  }),
  column.accessor("last_attempt_at", {
    header: "Last attempt",
    cell: ({ getValue }) => dateOrDash(getValue()),
  }),
  column.accessor("next_attempt_at", {
    header: "Next try",
    cell: ({ getValue }) => dateOrDash(getValue()),
  }),
  column.accessor("updated_at", {
    header: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
]

/** Appends the row menu with "Retry now" for failed and retrying items. Not a saved column. */
export const withRetryColumn = (
  columns: TableColumnDef<CmsSyncItem>[],
  onRetry: (id: string) => void,
): TableColumnDef<CmsSyncItem>[] => [
  ...columns,
  column.display({
    id: "retry",
    cell: ({ row }) =>
      row.original.status === "failed" || row.original.status === "retrying" ? (
        <div className="flex justify-end">
          <ActionMenu
            groups={[
              {
                actions: [
                  {
                    icon: <ArrowPath />,
                    label: "Retry now",
                    onClick: () => onRetry(row.original.id),
                  },
                ],
              },
            ]}
          />
        </div>
      ) : null,
  }),
]
