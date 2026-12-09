import { NoRecords, NoResults } from "@medusajs/dashboard/components"
import { ArrowPath, ExclamationCircle, Window } from "@medusajs/icons"
import {
  Badge,
  DataTable as UiDataTable,
  Heading,
  Text,
  useDataTable,
  type DataTableCommand,
  type DataTableEmptyStateProps,
  type DataTableFilter,
  type DataTableRowSelectionState,
} from "@medusajs/ui"
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react"
import { useNavigate } from "react-router-dom"

import { ActionMenu } from "../../../action-menu"
import { SEARCH_DEBOUNCE_MS, TABLE_LABELS } from "../constants"
import { useDataTableUrlState } from "../hooks/use-data-table-url-state"
import type { TableColumnDef } from "../lib/table-adapters"
import type {
  ColumnVisibility,
  CurrentColumns,
  TableAction,
  TableActionMenu,
  TableConfiguration,
} from "../types"
import { ColumnVisibilityMenu } from "./column-visibility-menu"
import { DataTableActions, DataTableRefresh } from "./data-table-actions"
import { DataTableRowSkeleton } from "./data-table-row-skeleton"
import { ViewSelector } from "./view-selector"

const SELECT_COLUMN_ID = "select"
const MIN_SKELETON_ROWS = 5
const MAX_SKELETON_ROWS = 20

type RowSelection<TData> = {
  state: DataTableRowSelectionState
  onRowSelectionChange: (value: DataTableRowSelectionState) => void
  isRowSelectable?: (row: TData) => boolean
}

type DataTableProps<TData> = {
  data: TData[]
  columns: TableColumnDef<TData>[]
  filters: DataTableFilter[]
  commands?: DataTableCommand[]
  actions?: TableAction[]
  actionMenu?: TableActionMenu
  rowCount: number
  getRowId: (row: TData) => string
  rowHref?: (row: TData) => string | undefined
  emptyState?: DataTableEmptyStateProps
  heading?: string
  subHeading?: string
  /** Name of the active saved view, shown next to the heading. */
  viewName?: string | null
  prefix: string
  pageSize: number
  isLoading: boolean
  rowSelection?: RowSelection<TData>
  enableSearch: boolean
  layout: "fill" | "auto"
  columnVisibility: ColumnVisibility
  onColumnVisibilityChange: (visibility: ColumnVisibility) => void
  columnOrder: string[]
  onColumnOrderChange: (order: string[]) => void
  /** Enables column controls and the Views drawer for this view key. */
  viewKey?: string
  currentColumns: CurrentColumns
  currentConfiguration: TableConfiguration
  filterBarContent?: ReactNode
  onRefresh?: () => unknown
  notice?: ReactNode
  /** Shown in place of the rows when the data failed to load. */
  error?: { title: string; message: string } | null
}

type RowWrapper<TData> = { original: TData }

// `onRowClick` is typed with the row data, but the DataTable passes its row
// model (with `original`) at runtime.
const isRowWrapper = <TData,>(
  row: TData | RowWrapper<TData>
): row is RowWrapper<TData> =>
  typeof row === "object" && row !== null && "original" in row

const unwrapRow = <TData,>(row: TData | RowWrapper<TData>): TData =>
  isRowWrapper(row) ? row.original : row

const toAppHref = (href: string) => (href.startsWith("/") ? `/app${href}` : `/app/${href}`)

export const DataTable = <TData,>({
  data,
  columns,
  filters,
  commands,
  actions,
  actionMenu,
  rowCount,
  getRowId,
  rowHref,
  emptyState,
  heading,
  subHeading,
  viewName,
  prefix,
  pageSize,
  isLoading,
  rowSelection,
  enableSearch,
  layout,
  columnVisibility,
  onColumnVisibilityChange,
  columnOrder,
  onColumnOrderChange,
  viewKey,
  currentColumns,
  currentConfiguration,
  filterBarContent,
  onRefresh,
  notice,
  error,
}: DataTableProps<TData>) => {
  const navigate = useNavigate()
  const [viewDrawerOpen, setViewDrawerOpen] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const isRowSelectionEnabled = Boolean(rowSelection)
  const hasFilters = filters.length > 0
  const hasSorting = columns.some((column) => column.enableSorting)
  const filterIds = useMemo(() => filters.map((filter) => filter.id), [filters])

  const urlState = useDataTableUrlState({
    prefix,
    filterIds,
    pageSize,
    searchDebounceMs: SEARCH_DEBOUNCE_MS,
  })

  // The selection checkbox column is always visible, first, and never saved.
  const effectiveVisibility = useMemo(
    () =>
      isRowSelectionEnabled
        ? { ...columnVisibility, [SELECT_COLUMN_ID]: true }
        : columnVisibility,
    [columnVisibility, isRowSelectionEnabled]
  )

  const effectiveColumnOrder = useMemo(
    () =>
      isRowSelectionEnabled
        ? [SELECT_COLUMN_ID, ...columnOrder.filter((id) => id !== SELECT_COLUMN_ID)]
        : columnOrder,
    [columnOrder, isRowSelectionEnabled]
  )

  const handleColumnVisibilityChange = useCallback(
    (visibility: ColumnVisibility) => {
      const { [SELECT_COLUMN_ID]: _select, ...rest } = visibility
      onColumnVisibilityChange(isRowSelectionEnabled ? rest : visibility)
    },
    [isRowSelectionEnabled, onColumnVisibilityChange]
  )

  const handleColumnOrderChange = useCallback(
    (order: string[]) =>
      onColumnOrderChange(order.filter((id) => id !== SELECT_COLUMN_ID)),
    [onColumnOrderChange]
  )

  // Drop selected ids that disappeared after a refetch or delete.
  useEffect(() => {
    if (!rowSelection) {
      return
    }

    const selectedIds = Object.keys(rowSelection.state).filter(
      (id) => rowSelection.state[id]
    )

    if (!selectedIds.length) {
      return
    }

    const existingIds = new Set(data.map((row) => getRowId(row)))
    const kept = selectedIds.filter((id) => existingIds.has(id))

    if (kept.length !== selectedIds.length) {
      rowSelection.onRowSelectionChange(
        Object.fromEntries(kept.map((id) => [id, true]))
      )
    }
  }, [data, getRowId, rowSelection])

  const handleRowClick = useCallback(
    (event: MouseEvent<HTMLTableRowElement>, row: TData) => {
      const href = rowHref?.(unwrapRow(row))

      if (!href) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.button === 1) {
        window.open(toAppHref(href), "_blank", "noreferrer")
        return
      }

      if (event.shiftKey) {
        window.open(toAppHref(href), undefined, "noreferrer")
        return
      }

      navigate(href)
    },
    [navigate, rowHref]
  )

  const handleRefresh = useCallback(async () => {
    if (!onRefresh || isRefreshing) {
      return
    }

    setIsRefreshing(true)

    try {
      await onRefresh()
    } finally {
      setIsRefreshing(false)
    }
  }, [isRefreshing, onRefresh])

  const isTableLoading = isLoading || isRefreshing
  const showRowSkeleton = isTableLoading || urlState.isSearchPending
  const isEmpty = !showRowSkeleton && !error && data.length === 0
  const isFiltered =
    Object.keys(currentConfiguration.filters).length > 0 ||
    currentConfiguration.search !== ""

  const instance = useDataTable({
    data,
    columns,
    filters,
    commands,
    rowCount,
    getRowId,
    isLoading: isTableLoading,
    onRowClick: rowHref ? handleRowClick : undefined,
    pagination: {
      state: urlState.pagination,
      onPaginationChange: urlState.onPaginationChange,
    },
    filtering: hasFilters
      ? { state: urlState.filtering, onFilteringChange: urlState.onFilteringChange }
      : undefined,
    sorting: hasSorting
      ? { state: urlState.sorting, onSortingChange: urlState.onSortingChange }
      : undefined,
    search: enableSearch
      ? {
          state: urlState.searchInput,
          onSearchChange: urlState.onSearchChange,
        }
      : undefined,
    rowSelection: rowSelection
      ? {
          state: rowSelection.state,
          onRowSelectionChange: rowSelection.onRowSelectionChange,
          enableRowSelection: rowSelection.isRowSelectable
            ? (row) => rowSelection.isRowSelectable?.(row.original) ?? true
            : true,
        }
      : undefined,
    columnVisibility: viewKey
      ? {
          state: effectiveVisibility,
          onColumnVisibilityChange: handleColumnVisibilityChange,
        }
      : undefined,
    columnOrder: viewKey
      ? {
          state: effectiveColumnOrder,
          onColumnOrderChange: handleColumnOrderChange,
        }
      : undefined,
  })

  const viewMenuGroups: TableActionMenu["groups"] = [
    {
      actions: [
        {
          icon: <Window />,
          label: TABLE_LABELS.views,
          onClick: () => setViewDrawerOpen(true),
        },
        ...(onRefresh
          ? [
              {
                icon: <ArrowPath />,
                label: TABLE_LABELS.refresh,
                onClick: handleRefresh,
                disabled: isRefreshing,
              },
            ]
          : []),
      ],
    },
    ...(actionMenu?.groups ?? []),
  ]

  return (
    <UiDataTable
      instance={instance}
      className={
        layout === "fill" ? "h-full [&_tr]:last-of-type:!border-b" : undefined
      }
    >
      <UiDataTable.Toolbar
        className="flex flex-col items-start justify-between gap-2 md:flex-row md:items-center"
        translations={{
          clearAll: TABLE_LABELS.clearAll,
          sort: TABLE_LABELS.sort,
          columns: TABLE_LABELS.columns,
        }}
        filterBarContent={filterBarContent}
      >
        <div className="flex w-full items-center justify-between gap-x-6">
          <div className="flex min-w-0 items-center gap-x-4">
            {(heading || subHeading) && (
              <div className="min-w-0">
                {heading && <Heading>{heading}</Heading>}
                {subHeading && (
                  <Text size="small" className="text-ui-fg-subtle">
                    {subHeading}
                  </Text>
                )}
              </div>
            )}
            {viewName && (
              <Badge size="2xsmall" className="shrink-0">
                {viewName}
              </Badge>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-x-2">
            {hasFilters && (
              <UiDataTable.FilterMenu tooltip={TABLE_LABELS.filter} />
            )}
            {hasSorting && <UiDataTable.SortingMenu tooltip={TABLE_LABELS.sort} />}
            {viewKey && (
              <ColumnVisibilityMenu
                instance={instance}
                tooltip={TABLE_LABELS.columns}
              />
            )}
            {enableSearch && (
              <div className="w-full md:w-auto">
                <UiDataTable.Search placeholder={TABLE_LABELS.search} />
              </div>
            )}
            {actions?.length ? <DataTableActions actions={actions} /> : null}
            {!viewKey && onRefresh && (
              <DataTableRefresh
                onRefresh={handleRefresh}
                isRefreshing={isRefreshing}
              />
            )}
            {viewKey ? (
              <ActionMenu variant="primary" groups={viewMenuGroups} />
            ) : (
              actionMenu && <ActionMenu variant="primary" groups={actionMenu.groups} />
            )}
          </div>
        </div>
      </UiDataTable.Toolbar>
      {notice && <div className="border-t px-6 py-3">{notice}</div>}
      {showRowSkeleton ? (
        <DataTableRowSkeleton
          rowCount={Math.min(Math.max(MIN_SKELETON_ROWS, pageSize), MAX_SKELETON_ROWS)}
        />
      ) : error ? (
        <NoRecords
          icon={<ExclamationCircle className="text-ui-fg-error" />}
          title={error.title}
          message={error.message}
        />
      ) : isEmpty && isFiltered ? (
        <NoResults
          title={emptyState?.filtered?.heading}
          message={emptyState?.filtered?.description}
        />
      ) : isEmpty ? (
        <NoRecords
          title={emptyState?.empty?.heading}
          message={emptyState?.empty?.description}
        />
      ) : (
        <>
          <UiDataTable.Table emptyState={emptyState} />
          <UiDataTable.Pagination translations={TABLE_LABELS.pagination} />
        </>
      )}
      {commands?.length ? (
        <UiDataTable.CommandBar selectedLabel={(count) => `${count} selected`} />
      ) : null}
      {viewKey && (
        <ViewSelector
          viewKey={viewKey}
          currentColumns={currentColumns}
          currentConfiguration={currentConfiguration}
          open={viewDrawerOpen}
          onOpenChange={setViewDrawerOpen}
        />
      )}
    </UiDataTable>
  )
}
