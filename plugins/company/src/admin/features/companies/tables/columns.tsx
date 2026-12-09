import { createDataTableColumnHelper } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { CompanyStatusBadge } from "../components/company-status-badge"
import type { AdminCompany } from "../types"

const column = createDataTableColumnHelper<AdminCompany>()

// Ids match `adminCompanyColumns` in src/api/projections/company-columns.ts,
// so saved views can show, hide and reorder them.
export const createCompanyColumns = () => [
  column.accessor("name", {
    header: "Name",
    enableSorting: true,
    sortLabel: "Name",
  }),
  column.accessor("email", {
    header: "Email",
    enableSorting: true,
    sortLabel: "Email",
  }),
  column.accessor("status", {
    header: "Status",
    cell: ({ getValue }) => <CompanyStatusBadge status={getValue()} />,
  }),
  column.accessor("currency_code", {
    header: "Currency",
    cell: ({ getValue }) => getValue().toUpperCase(),
  }),
  column.accessor("phone", {
    header: "Phone",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("tax_id", {
    header: "Tax ID",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("created_at", {
    header: "Created",
    enableSorting: true,
    sortLabel: "Created",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
  column.accessor("updated_at", {
    header: "Updated",
    enableSorting: true,
    sortLabel: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
]
