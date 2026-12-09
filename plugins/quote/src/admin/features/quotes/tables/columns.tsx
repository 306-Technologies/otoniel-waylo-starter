import { getStylizedAmount } from "@medusajs/dashboard/lib"
import { createDataTableColumnHelper } from "@medusajs/ui"
import { PersonCell } from "@waylo-commerce/admin-ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { QuoteStatusBadge } from "../components/quote-status-badge"
import type { AdminQuote } from "../types"

const column = createDataTableColumnHelper<AdminQuote>()

const optionalDate = (value: string | null | undefined) =>
  value ? formatDateAndTime(value) : "-"

// Ids match `adminQuoteColumns` in src/api/projections/quote-columns.ts, so
// saved views can show, hide and reorder them. Dotted keys set `id`
// explicitly, because TanStack would otherwise turn `a.b` into `a_b`.
export const createQuoteColumns = () => [
  column.accessor("draft_order.display_id", {
    id: "draft_order.display_id",
    header: "Quote",
    cell: ({ getValue }) => `#${getValue()}`,
  }),
  column.accessor("company.name", {
    id: "company.name",
    header: "Company",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("customer.email", {
    id: "customer.email",
    header: "Buyer",
    cell: ({ row }) => <PersonCell person={row.original.customer} showEmail />,
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <QuoteStatusBadge status={getValue()} />,
  }),
  column.accessor("draft_order.total", {
    id: "draft_order.total",
    header: "Total",
    cell: ({ getValue, row }) =>
      getStylizedAmount(getValue(), row.original.draft_order.currency_code),
  }),
  column.accessor("expires_at", {
    header: "Expires",
    enableSorting: true,
    sortLabel: "Expires",
    cell: ({ getValue }) => optionalDate(getValue()),
  }),
  column.accessor("created_at", {
    header: "Requested",
    enableSorting: true,
    sortLabel: "Requested",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("accepted_at", {
    header: "Accepted",
    enableSorting: true,
    sortLabel: "Accepted",
    cell: ({ getValue }) => optionalDate(getValue()),
  }),
  column.accessor("updated_at", {
    header: "Updated",
    enableSorting: true,
    sortLabel: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
]
