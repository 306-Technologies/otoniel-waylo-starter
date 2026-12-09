import { Badge, createDataTableColumnHelper, Text, Tooltip } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { ACTION_LABELS, STATUS_LABELS } from "../labels"
import type { AutomationDelivery } from "../types"

export type DeliveryRow = AutomationDelivery & { event_label: string }

const column = createDataTableColumnHelper<DeliveryRow>()

const formatOptionalDate = (value: string | null) =>
  value ? formatDateAndTime(value) : "-"

// Ids match `adminAutomationDeliveryColumns` in
// src/api/projections/automation-columns.ts, so saved views can show, hide and
// reorder them.
export const createDeliveryColumns = () => [
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => (
      <Badge size="2xsmall" color={STATUS_LABELS[getValue()].color}>
        {STATUS_LABELS[getValue()].label}
      </Badge>
    ),
  }),
  column.accessor("event_name", {
    header: "Event",
    cell: ({ row }) => row.original.event_label,
  }),
  column.accessor("action_type", {
    header: "Action",
    cell: ({ getValue }) => ACTION_LABELS[getValue()],
  }),
  column.accessor("attempts", {
    header: "Attempts",
    cell: ({ row }) =>
      row.original.attempt_log.length ? (
        <Tooltip
          content={
            <ol className="flex flex-col gap-y-1">
              {row.original.attempt_log.map((attempt) => (
                <li key={attempt.attempt}>
                  #{attempt.attempt} · {formatDateAndTime(attempt.attempted_at)} ·{" "}
                  {attempt.ok ? "OK" : attempt.error ?? "Failed"}
                  {attempt.response_status ? ` (${attempt.response_status})` : ""}
                </li>
              ))}
            </ol>
          }
        >
          <Text size="small" className="underline decoration-dotted">
            {row.original.attempts}
          </Text>
        </Tooltip>
      ) : (
        row.original.attempts
      ),
  }),
  column.accessor("response_status", {
    header: "Result",
    cell: ({ row }) => (
      <div className="flex max-w-[280px] flex-col">
        <Text size="small">{row.original.response_status ?? "-"}</Text>
        {row.original.last_error && (
          <Text
            size="xsmall"
            className="text-ui-fg-subtle truncate"
            title={row.original.last_error}
          >
            {row.original.last_error}
          </Text>
        )}
      </div>
    ),
  }),
  column.accessor("created_at", {
    header: "When",
    cell: ({ row }) => (
      <div className="flex flex-col">
        <Text size="small">{formatDateAndTime(row.original.created_at)}</Text>
        {row.original.next_attempt_at && row.original.status === "retrying" && (
          <Text size="xsmall" className="text-ui-fg-subtle">
            Next try {formatDateAndTime(row.original.next_attempt_at, false)}
          </Text>
        )}
      </div>
    ),
  }),
  column.accessor("last_attempt_at", {
    header: "Last attempt",
    cell: ({ getValue }) => formatOptionalDate(getValue()),
  }),
  column.accessor("next_attempt_at", {
    header: "Next attempt",
    cell: ({ getValue }) => formatOptionalDate(getValue()),
  }),
  column.accessor("is_test", {
    header: "Test",
    cell: ({ getValue }) => (getValue() ? "Yes" : "No"),
  }),
]
