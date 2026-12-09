import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useImports } from "../queries"
import type {
  Import,
  ImportPlatform,
  ListImportsQuery,
} from "../types"
import { createImportColumns } from "./import-columns"
import {
  IMPORT_PLATFORMS,
  importFilters,
} from "./import-filters"

/** Matches `src/api/admin/views/imports/columns`. */
const IMPORT_VIEW_ENTITY = "imports"

const isPlatform = (value: string): value is ImportPlatform =>
  IMPORT_PLATFORMS.some((platform) => platform === value)

// The list route takes `platform` as repeated keys, has no search, and always
// sorts newest first, so this maps the query itself and drops `q` and `order`.
const toListImportsQuery = (
  query: ConfigurableTableQuery,
): ListImportsQuery => {
  const platform = toStringList(query.platform)?.filter(isPlatform)

  return {
    limit: query.limit,
    offset: query.offset,
    ...(platform?.length ? { platform } : {}),
  }
}

const useImportTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<Import> => {
  const { data, isLoading, isError, error, refetch } = useImports(
    toListImportsQuery(query),
  )

  return {
    data: data?.imports,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const importsTableAdapter = createTableAdapter<Import>({
  entity: IMPORT_VIEW_ENTITY,
  entityName: "Imports",
  filters: importFilters,
  enableSearch: false,
  // `GET /admin/imports` caps `limit` at 100.
  maxPageSize: 100,
  getColumns: () => createImportColumns(),
  useData: useImportTableData,
  getRowHref: (item) => `/imports/${item.id}`,
  emptyState: {
    empty: {
      heading: "No imports",
      description: "There are no imports to display.",
    },
    filtered: {
      heading: "No matching imports",
      description: "Try changing the filters.",
    },
  },
})
