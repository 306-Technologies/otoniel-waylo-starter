import { Adjustments } from "@medusajs/icons"
import {
  Checkbox,
  DropdownMenu,
  IconButton,
  Input,
  Text,
  Tooltip,
  type useDataTable,
} from "@medusajs/ui"
import { useMemo, useState, type KeyboardEvent } from "react"

import { TABLE_LABELS } from "../constants"

type DataTableInstance<TData> = ReturnType<typeof useDataTable<TData>>

type ColumnVisibilityMenuProps<TData> = {
  instance: DataTableInstance<TData>
  tooltip?: string
}

// `meta.name` (set on columns built from the columns API), then a plain-text
// header, then the column id.
const columnLabel = (id: string, meta: unknown, header: unknown) => {
  if (
    typeof meta === "object" &&
    meta !== null &&
    "name" in meta &&
    typeof meta.name === "string" &&
    meta.name
  ) {
    return meta.name
  }

  return typeof header === "string" && header ? header : id
}

/**
 * Medusa UI's column visibility menu with a search box, for tables with many
 * columns. "Toggle all" acts on the columns the search matches.
 */
export function ColumnVisibilityMenu<TData>({
  instance,
  tooltip,
}: ColumnVisibilityMenuProps<TData>) {
  const [search, setSearch] = useState("")

  const columns = instance.getAllColumns().filter((column) => column.getCanHide())

  const matches = useMemo(() => {
    const term = search.trim().toLowerCase()

    return columns
      .map((column) => ({
        column,
        label: columnLabel(
          column.id,
          column.columnDef.meta,
          column.columnDef.header
        ),
      }))
      .filter(({ label }) => !term || label.toLowerCase().includes(term))
  }, [columns, search])

  if (!columns.length) {
    return null
  }

  const allVisible = matches.every(({ column }) => column.getIsVisible())
  const someVisible = matches.some(({ column }) => column.getIsVisible())

  const toggleAll = () => {
    instance.setColumnVisibility((current) => ({
      ...current,
      ...Object.fromEntries(
        matches.map(({ column }) => [column.id, !allVisible])
      ),
    }))
  }

  // Keep typing in the search box from moving focus to a matching item.
  const stopTypeahead = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape" && event.key !== "ArrowDown") {
      event.stopPropagation()
    }
  }

  const trigger = (
    <DropdownMenu.Trigger asChild>
      <IconButton size="small">
        <Adjustments />
      </IconButton>
    </DropdownMenu.Trigger>
  )

  return (
    <DropdownMenu onOpenChange={(open) => !open && setSearch("")}>
      {tooltip ? <Tooltip content={tooltip}>{trigger}</Tooltip> : trigger}
      <DropdownMenu.Content
        align="end"
        className="min-w-[220px] max-h-[400px] overflow-hidden"
      >
        <div className="p-1">
          <Input
            size="small"
            type="search"
            autoFocus
            placeholder={TABLE_LABELS.searchColumns}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            onKeyDown={stopTypeahead}
          />
        </div>
        <DropdownMenu.Separator />
        {matches.length ? (
          <>
            <DropdownMenu.Item
              onSelect={(event) => {
                event.preventDefault()
                toggleAll()
              }}
            >
              <div className="flex items-center gap-x-2">
                <Checkbox
                  checked={
                    allVisible ? true : someVisible ? "indeterminate" : false
                  }
                />
                <span>{TABLE_LABELS.toggleAll}</span>
              </div>
            </DropdownMenu.Item>
            <DropdownMenu.Separator />
            <div className="max-h-[250px] overflow-y-auto">
              {matches.map(({ column, label }) => (
                <DropdownMenu.Item
                  key={column.id}
                  onSelect={(event) => {
                    event.preventDefault()
                    column.toggleVisibility()
                  }}
                >
                  <div className="flex items-center gap-x-2">
                    <Checkbox checked={column.getIsVisible()} />
                    <span className="truncate">{label}</span>
                  </div>
                </DropdownMenu.Item>
              ))}
            </div>
          </>
        ) : (
          <Text size="small" className="text-ui-fg-subtle px-2 py-2">
            {TABLE_LABELS.noColumns}
          </Text>
        )}
      </DropdownMenu.Content>
    </DropdownMenu>
  )
}
