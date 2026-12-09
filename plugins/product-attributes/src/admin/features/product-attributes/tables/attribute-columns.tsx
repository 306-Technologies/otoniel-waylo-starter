import { Badge, createDataTableColumnHelper, Text } from "@medusajs/ui"
import { formatDateAndTime } from "@waylo-commerce/utils"
import { isChoiceType, type ProductAttribute, TYPE_LABELS } from "../types"

const column = createDataTableColumnHelper<ProductAttribute>()

const YesNo = ({ value }: { value: boolean }) => (
  <Badge size="2xsmall" color={value ? "green" : "grey"}>
    {value ? "Yes" : "No"}
  </Badge>
)

// Ids match `adminProductAttributeColumns` in src/api/projections/product-attribute-columns.ts,
// so saved views can show, hide and reorder them.
export const createAttributeColumns = () => [
  column.accessor("label", {
    header: "Label",
    enableSorting: true,
    sortLabel: "Label",
    cell: ({ getValue }) => (
      <Text size="small" weight="plus">
        {getValue()}
      </Text>
    ),
  }),
  column.accessor("handle", {
    header: "Handle",
    enableSorting: true,
    sortLabel: "Handle",
  }),
  column.accessor("type", {
    header: "Type",
    enableSorting: true,
    sortLabel: "Type",
    cell: ({ row }) =>
      `${TYPE_LABELS[row.original.type]}${row.original.unit ? ` (${row.original.unit})` : ""}`,
  }),
  column.accessor("options", {
    header: "Options",
    cell: ({ row }) => (isChoiceType(row.original.type) ? row.original.options.length : "-"),
  }),
  column.accessor("is_filterable", {
    header: "Filterable",
    enableSorting: true,
    sortLabel: "Filterable",
    cell: ({ getValue }) => <YesNo value={getValue()} />,
  }),
  column.accessor("is_visible", {
    header: "Visible",
    enableSorting: true,
    sortLabel: "Visible",
    cell: ({ getValue }) => <YesNo value={getValue()} />,
  }),
  column.accessor("rank", {
    header: "Rank",
    enableSorting: true,
    sortLabel: "Rank",
  }),
  column.accessor("updated_at", {
    header: "Updated",
    enableSorting: true,
    sortLabel: "Updated",
    cell: ({ getValue }) => formatDateAndTime(getValue()),
  }),
]
