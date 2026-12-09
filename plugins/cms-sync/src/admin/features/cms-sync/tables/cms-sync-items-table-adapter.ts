import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
  type TableAdapter,
} from "@waylo-commerce/admin-ui"
import { useCmsSyncItems, useCmsSyncStatus } from "../queries"
import type { CmsSyncItem, ListItemsQuery } from "../types"
import { createCmsSyncItemColumns, withRetryColumn } from "./columns"
import { cmsSyncItemFilters, isCmsSyncItemFilter, statusesFor } from "./filters"

/** Matches `src/api/admin/views/cms-sync-items/columns`. */
const CMS_SYNC_ITEM_VIEW_ENTITY = "cms-sync-items"

// The list route has no search and always sorts by the latest change, so this
// maps the query itself and drops `q` and `order`.
const toListItemsQuery = (query: ConfigurableTableQuery): ListItemsQuery => {
  const [value] = toStringList(query.status) ?? []
  const status = statusesFor(isCmsSyncItemFilter(value) ? value : "attention")

  return {
    limit: query.limit,
    offset: query.offset,
    ...(status ? { status } : {}),
  }
}

// Polls while a full sync runs or items wait to be sent, like the status section.
const useCmsSyncItemTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<CmsSyncItem> => {
  const { data: status } = useCmsSyncStatus()
  const counts = status?.status.counts
  const busy =
    status?.status.run?.status === "running" ||
    (counts?.pending ?? 0) > 0 ||
    (counts?.retrying ?? 0) > 0
  const { data, isLoading, isError, error, refetch } = useCmsSyncItems(
    toListItemsQuery(query),
    busy,
  )

  return {
    data: data?.items,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

/** Build it with `useMemo` in the section: the retry action needs its mutation. */
export const createCmsSyncItemsTableAdapter = (
  onRetry: (id: string) => void,
): TableAdapter<CmsSyncItem> =>
  createTableAdapter<CmsSyncItem>({
    entity: CMS_SYNC_ITEM_VIEW_ENTITY,
    entityName: "Records",
    queryPrefix: "records",
    filters: cmsSyncItemFilters,
    enableSearch: false,
    // `GET /admin/cms-sync/items` caps `limit` at 100.
    maxPageSize: 100,
    getColumns: () => createCmsSyncItemColumns(),
    extendColumns: (columns) => withRetryColumn(columns, onRetry),
    useData: useCmsSyncItemTableData,
    emptyState: {
      empty: {
        heading: "No failing records",
        description: "There are no failing records to display.",
      },
    },
  })
