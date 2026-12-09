import { ExclamationCircle, InformationCircle } from "@medusajs/icons"
import { clx, createDataTableColumnHelper, Text, Tooltip } from "@medusajs/ui"
import {
  ProductActionBadge,
  ProductOutcomeBadge,
} from "../components/status-badges"
import type { Import, ImportProduct } from "../types"

const money = (amount: number, currency: string) =>
  new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency.toUpperCase(),
  }).format(amount)

// The reason and warnings sit in a tooltip, so a long note doesn't stretch the table. The drawer shows them in full.
const NotesIcon = ({ product }: { product: ImportProduct }) => {
  const notes = [product.reason, ...product.warnings].filter(
    (note): note is string => Boolean(note),
  )
  if (!notes.length) {
    return null
  }
  const blocking = product.reason !== null && product.action !== "skip"
  return (
    <Tooltip
      content={
        <ul className="flex max-w-xs flex-col gap-y-1">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      }
    >
      <span
        className={clx(
          "inline-flex items-center gap-x-1",
          blocking ? "text-ui-fg-error" : "text-ui-tag-orange-icon",
        )}
        aria-label={notes.join(". ")}
      >
        {blocking ? <ExclamationCircle /> : <InformationCircle />}
        {notes.length > 1 && (
          <span className="txt-compact-xsmall tabular-nums">
            {notes.length}
          </span>
        )}
      </span>
    </Tooltip>
  )
}

const column = createDataTableColumnHelper<ImportProduct>()

// Ids match `adminImportProductColumns` in src/api/projections/import-columns.ts,
// so saved views can show, hide and reorder them. The result column only exists once the import started.
export const createImportProductColumns = (
  importRecord: Import,
  started: boolean,
) => [
  column.accessor("rows", {
    header: "Row",
    cell: ({ getValue }) => {
      const rows = getValue()
      return rows.length > 1
        ? `${rows[0]}–${rows[rows.length - 1]}`
        : String(rows[0] ?? "")
    },
  }),
  column.accessor("title", {
    header: "Product",
    cell: ({ getValue }) => (
      <Text size="small" weight="plus" className="truncate">
        {getValue() ?? "Untitled"}
      </Text>
    ),
  }),
  column.accessor("variant_count", { header: "Variants" }),
  column.display({
    id: "price",
    header: "Price",
    cell: ({ row }) => {
      const { min_price, max_price } = row.original
      if (min_price === null || max_price === null) {
        return "–"
      }
      return min_price === max_price
        ? money(min_price, importRecord.currency_code)
        : `${money(min_price, importRecord.currency_code)} – ${money(max_price, importRecord.currency_code)}`
    },
  }),
  // DataTable reserves the column id "action" for row actions and pins it to 56px, which cut the badge off.
  column.accessor("action", {
    id: "plan",
    header: "Plan",
    cell: ({ getValue }) => (
      <span className="whitespace-nowrap">
        <ProductActionBadge action={getValue()} />
      </span>
    ),
  }),
  ...(started
    ? [
        column.accessor("outcome", {
          header: "Result",
          cell: ({ getValue }) => (
            <span className="whitespace-nowrap">
              <ProductOutcomeBadge outcome={getValue()} />
            </span>
          ),
        }),
      ]
    : []),
  column.display({
    id: "notes",
    header: "Notes",
    cell: ({ row }) => <NotesIcon product={row.original} />,
  }),
  column.accessor("handle", {
    header: "Handle",
    cell: ({ getValue }) => getValue() ?? "-",
  }),
  column.accessor("image_count", { header: "Images" }),
]
