import { getStylizedAmount } from "@medusajs/dashboard/lib"
import { createDataTableColumnHelper } from "@medusajs/ui"
import { PersonCell } from "@waylo-commerce/admin-ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { ApprovalStatusBadge } from "../components/approval-status-badge"
import { REASON_LABEL } from "../labels"
import type { ApprovalRequest } from "../types"

const column = createDataTableColumnHelper<ApprovalRequest>()

// Ids match `adminApprovalRequestColumns` in
// src/api/projections/approval-request-columns.ts, so saved views can show,
// hide and reorder them.
export const createApprovalRequestColumns = () => [
  column.accessor("requested_by", {
    header: "Requested by",
    cell: ({ getValue }) => <PersonCell person={getValue()} showEmail />,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <ApprovalStatusBadge status={getValue()} />,
  }),
  column.accessor("reasons", {
    header: "Reason",
    cell: ({ getValue }) =>
      getValue()
        .map((reason) => REASON_LABEL[reason])
        .join(", "),
  }),
  column.accessor("cart_total", {
    header: "Total",
    enableSorting: true,
    sortLabel: "Total",
    cell: ({ getValue, row }) =>
      getStylizedAmount(getValue(), row.original.currency_code),
  }),
  column.accessor("approvals_count", {
    header: "Approvals",
    cell: ({ getValue, row }) =>
      `${getValue()} of ${row.original.required_approvals}`,
  }),
  column.accessor("created_at", {
    header: "Requested",
    enableSorting: true,
    sortLabel: "Requested",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("expires_at", {
    header: "Expires",
    enableSorting: true,
    sortLabel: "Expires",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("updated_at", {
    header: "Updated",
    enableSorting: true,
    sortLabel: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("currency_code", {
    header: "Currency",
    cell: ({ getValue }) => getValue().toUpperCase(),
  }),
]
