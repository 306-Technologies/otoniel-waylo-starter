import {
  Button,
  Container,
  createDataTableColumnHelper,
  type DataTableCommand,
  type DataTableRowSelectionState,
} from "@medusajs/ui"
import { useEffect, useMemo, useState } from "react"

import { DataTable } from "./components/data-table"
import { PageSizeSelect } from "./components/page-size-select"
import { SaveViewDialog } from "./components/save-view-dialog"
import { SaveViewDropdown } from "./components/save-view-dropdown"
import {
  CONFIGURABLE_TABLE_ID,
  DEFAULT_PAGE_SIZE,
  TABLE_LABELS,
} from "./constants"
import { useConfigurableTableColumns } from "./hooks/use-configurable-table-columns"
import { usePageSize } from "./hooks/use-page-size"
import { useTableConfiguration } from "./hooks/use-table-configuration"
import { getEntityColumnAdapter } from "./lib/entity-adapters"
import { parseFilterParam } from "./lib/query-params"
import {
  getDefaultRowId,
  lockUnhideableColumns,
  type TableAdapter,
} from "./lib/table-adapters"
import type {
  ConfigurableTableQuery,
  TableAction,
  TableActionMenu,
} from "./types"

export type ConfigurableDataTableProps<TData> = {
  adapter: TableAdapter<TData>
  heading?: string
  subHeading?: string
  pageSize?: number
  layout?: "fill" | "auto"
  actions?: TableAction[]
  actionMenu?: TableActionMenu
}

/**
 * List table with configurable columns and saved views. Columns come from
 * `/admin/views/<entity>/columns`; views, the per-user active view and the
 * system default are stored server side through the Medusa views API.
 */
export function ConfigurableDataTable<TData>({
  adapter,
  heading,
  subHeading,
  pageSize: pageSizeProp,
  layout = "fill",
  actions,
  actionMenu,
}: ConfigurableDataTableProps<TData>) {
  const [saveDialogOpen, setSaveDialogOpen] = useState(false)
  const [rowSelection, setRowSelection] = useState<DataTableRowSelectionState>(
    {}
  )

  const entity = adapter.entity
  const viewKey = adapter.configKey ?? entity
  const queryPrefix = adapter.queryPrefix ?? ""
  const filters = useMemo(() => adapter.filters ?? [], [adapter.filters])
  const filterIds = useMemo(() => filters.map((filter) => filter.id), [filters])
  const enableViewConfiguration = adapter.enableViewConfiguration ?? true
  const enableRowSelection =
    Boolean(adapter.enableRowSelection) || Boolean(adapter.commands?.length)
  const columnAdapter =
    adapter.columnAdapter ?? getEntityColumnAdapter<TData>(entity)

  const {
    pageSize,
    setPageSize,
    options: pageSizeOptions,
  } = usePageSize(
    queryPrefix,
    pageSizeProp ?? adapter.pageSize ?? DEFAULT_PAGE_SIZE,
    adapter.maxPageSize
  )

  const configuration = useTableConfiguration({
    entity,
    viewKey,
    queryPrefix,
    filterIds,
    enableViewConfiguration,
    getDefaultVisible: columnAdapter?.getDefaultVisible,
  })

  const {
    activeView,
    createView,
    updateView,
    setActiveView,
    currentColumns,
    currentConfiguration,
    queryParams,
    apiColumns,
  } = configuration

  // A new search, sort, filter set or page invalidates the selection.
  const selectionKey = JSON.stringify([currentConfiguration, queryParams.offset])

  useEffect(() => {
    setRowSelection({})
  }, [selectionKey])

  const query = useMemo<ConfigurableTableQuery>(() => {
    const parsedFilters = Object.fromEntries(
      filterIds
        .filter((id) => queryParams[id] !== undefined)
        .map((id) => [id, parseFilterParam(queryParams[id] ?? "")])
    )

    return {
      ...parsedFilters,
      ...(queryParams.q ? { q: queryParams.q } : {}),
      ...(queryParams.order ? { order: queryParams.order } : {}),
      fields: configuration.requiredFields,
      limit: pageSize,
      offset: queryParams.offset ? Number(queryParams.offset) : 0,
    }
  }, [configuration.requiredFields, filterIds, pageSize, queryParams])

  const result = adapter.useData(configuration.requiredFields, query)

  const generatedColumns = useConfigurableTableColumns(apiColumns, columnAdapter)
  const customColumns = adapter.getColumns
    ? adapter.getColumns(apiColumns ?? [], {
        visibleColumns: configuration.visibleColumns,
      })
    : undefined
  // Hand-written columns follow the columns API on which ones can be hidden.
  const baseColumns = customColumns
    ? lockUnhideableColumns(customColumns, apiColumns ?? [])
    : generatedColumns
  const extendedColumns = adapter.extendColumns
    ? adapter.extendColumns(baseColumns, apiColumns ?? [])
    : baseColumns
  const columns = useMemo(
    () =>
      enableRowSelection
        ? [createDataTableColumnHelper<TData>().select(), ...extendedColumns]
        : extendedColumns,
    [enableRowSelection, extendedColumns]
  )

  // Run a command on the selection, then clear it so the next action starts
  // from a fresh selection.
  const commands = useMemo<DataTableCommand[] | undefined>(
    () =>
      adapter.commands?.map((command) => ({
        ...command,
        action: async (selection) => {
          await command.action(selection)
          setRowSelection({})
        },
      })),
    [adapter.commands]
  )


  const savedConfiguration = {
    visible_columns: currentColumns.visible,
    column_order: currentColumns.order,
    filters: currentConfiguration.filters,
    sorting: currentConfiguration.sorting,
    search: currentConfiguration.search,
  }

  const handleSaveAsDefault = async () => {
    try {
      if (activeView?.is_system_default) {
        await updateView.mutateAsync({
          name: activeView.name,
          configuration: savedConfiguration,
        })
        return
      }

      const { view_configuration } = await createView.mutateAsync({
        name: "Default",
        is_system_default: true,
        configuration: savedConfiguration,
      })

      // `set_active` is ignored for system defaults, so activate it for the
      // current user explicitly.
      if (view_configuration) {
        await setActiveView.mutateAsync(view_configuration.id)
      }
    } catch {
      // The mutation hooks already show an error toast.
    }
  }

  const handleUpdateExisting = async () => {
    if (!activeView) {
      return
    }

    await updateView
      .mutateAsync({ name: activeView.name, configuration: savedConfiguration })
      .catch(() => undefined)
  }

  const filterBarContent = (
    <>
      <PageSizeSelect
        value={pageSize}
        options={pageSizeOptions}
        onChange={setPageSize}
      />
      {enableViewConfiguration && configuration.hasConfigurationChanged && (
        <>
          <Button
            variant="secondary"
            size="small"
            type="button"
            onClick={configuration.handleClearConfiguration}
          >
            {TABLE_LABELS.clear}
          </Button>
          <SaveViewDropdown
            isDefaultView={!activeView || activeView.is_system_default}
            currentViewName={activeView?.name}
            onSaveAsDefault={handleSaveAsDefault}
            onUpdateExisting={handleUpdateExisting}
            onSaveAsNew={() => setSaveDialogOpen(true)}
          />
        </>
      )}
    </>
  )

  return (
    <Container className="divide-y p-0" id={CONFIGURABLE_TABLE_ID}>
      <DataTable
        data={result.data ?? []}
        columns={columns}
        filters={filters}
        commands={commands}
        actions={actions}
        actionMenu={actionMenu}
        rowCount={result.count ?? 0}
        getRowId={adapter.getRowId ?? ((row: TData) => getDefaultRowId(row))}
        rowHref={adapter.getRowHref}
        emptyState={
          adapter.emptyState ?? { empty: { heading: TABLE_LABELS.emptyState } }
        }
        heading={heading ?? adapter.entityName}
        subHeading={subHeading}
        viewName={activeView?.name}
        prefix={queryPrefix}
        pageSize={pageSize}
        isLoading={result.isLoading || configuration.isLoadingColumns}
        rowSelection={
          enableRowSelection
            ? {
                state: rowSelection,
                onRowSelectionChange: setRowSelection,
                isRowSelectable: adapter.isRowSelectable,
              }
            : undefined
        }
        enableSearch={adapter.enableSearch ?? true}
        layout={layout}
        columnVisibility={configuration.visibleColumns}
        onColumnVisibilityChange={configuration.handleColumnVisibilityChange}
        columnOrder={configuration.columnOrder}
        onColumnOrderChange={configuration.setColumnOrder}
        viewKey={enableViewConfiguration ? viewKey : undefined}
        currentColumns={currentColumns}
        currentConfiguration={currentConfiguration}
        filterBarContent={filterBarContent}
        onRefresh={result.refetch}
        notice={result.notice}
        error={
          result.isError
            ? {
                title: TABLE_LABELS.loadFailed(adapter.entityName),
                message: TABLE_LABELS.loadFailedMessage,
              }
            : null
        }
      />
      {saveDialogOpen && (
        <SaveViewDialog
          viewKey={viewKey}
          currentColumns={currentColumns}
          currentConfiguration={currentConfiguration}
          onClose={() => setSaveDialogOpen(false)}
          onSaved={() => setSaveDialogOpen(false)}
        />
      )}
    </Container>
  )
}
