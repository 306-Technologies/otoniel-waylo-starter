import { ProductCell, ProductHeader } from "@medusajs/dashboard/components"
import type { HttpTypes } from "@medusajs/framework/types"
import {
  createDataTableColumnHelper,
  DataTable,
  type DataTablePaginationState,
  type DataTableRowSelectionState,
  useDataTable,
} from "@medusajs/ui"
import { useState } from "react"
import { useVariantsForQuote } from "../queries"

const PAGE_SIZE = 50

type Variant = HttpTypes.AdminProductVariant

const column = createDataTableColumnHelper<Variant>()
const columns = [
  column.select(),
  column.display({
    id: "product",
    header: () => <ProductHeader />,
    cell: ({ row }) =>
      row.original.product ? <ProductCell product={row.original.product} /> : "-",
  }),
  column.accessor("sku", {
    header: "SKU",
    cell: ({ getValue }) => getValue() || "-",
  }),
  column.accessor("title", { header: "Variant" }),
]

export const AddItemsTable = ({
  onSelectionChange,
}: {
  onSelectionChange: (variantIds: string[]) => void
}) => {
  const [rowSelection, setRowSelection] = useState<DataTableRowSelectionState>({})
  const [search, setSearch] = useState("")
  const [pagination, setPagination] = useState<DataTablePaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  })
  const { data, isLoading } = useVariantsForQuote({
    limit: pagination.pageSize,
    offset: pagination.pageIndex * pagination.pageSize,
    ...(search ? { q: search } : {}),
  })

  const table = useDataTable({
    columns,
    data: data?.variants ?? [],
    getRowId: (variant) => variant.id,
    rowCount: data?.count ?? 0,
    isLoading,
    search: { state: search, onSearchChange: setSearch },
    pagination: { state: pagination, onPaginationChange: setPagination },
    rowSelection: {
      state: rowSelection,
      onRowSelectionChange: (state) => {
        setRowSelection(state)
        onSelectionChange(Object.keys(state).filter((id) => state[id]))
      },
    },
  })

  return (
    <DataTable instance={table}>
      <DataTable.Toolbar className="flex justify-end">
        <DataTable.Search placeholder="Search products or SKUs" />
      </DataTable.Toolbar>
      <DataTable.Table />
      <DataTable.Pagination />
    </DataTable>
  )
}
