import type { DataTableCommand, DataTableFilter } from "@medusajs/ui"
import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
  type TableAdapter,
} from "@waylo-commerce/admin-ui"
import { useImportProducts } from "../queries"
import type {
  Import,
  ImportProduct,
  ListImportProductsQuery,
} from "../types"
import { createImportProductColumns } from "./product-columns"
import { PRODUCT_ACTIONS, PRODUCT_OUTCOMES } from "./product-filters"

/** Matches `src/api/admin/views/import-products/columns`. */
const IMPORT_PRODUCT_VIEW_ENTITY = "import-products"

/** The products table's URL params start with `products_`. */
export const IMPORT_PRODUCTS_QUERY_PREFIX = "products"

const valuesOf = <T extends string>(value: unknown, allowed: T[]): T[] =>
  (toStringList(value) ?? []).filter((item): item is T =>
    allowed.some((option) => option === item),
  )

// The list route takes `action` and `outcome` as repeated keys, has no search,
// and always returns file order, so this maps the query itself and drops `q` and `order`.
const toListProductsQuery = (
  query: ConfigurableTableQuery,
): ListImportProductsQuery => {
  const action = valuesOf(query.action, PRODUCT_ACTIONS)
  const outcome = valuesOf(query.outcome, PRODUCT_OUTCOMES)

  return {
    limit: query.limit,
    offset: query.offset,
    ...(action.length ? { action } : {}),
    ...(outcome.length ? { outcome } : {}),
  }
}

type ImportProductsTableOptions = {
  importRecord: Import
  started: boolean
  /** Products can be selected and removed only before the import runs. */
  editable: boolean
  filters: DataTableFilter[]
  commands: DataTableCommand[]
  /** Opens the product drawer: the row links to the page with the product in the URL. */
  getRowHref: (product: ImportProduct) => string
}

/** The products table of one import. Build it with `useMemo` in the section. */
export const createImportProductsTableAdapter = ({
  importRecord,
  started,
  editable,
  filters,
  commands,
  getRowHref,
}: ImportProductsTableOptions): TableAdapter<ImportProduct> => {
  // Polls while the import runs, so each product's result updates on its own.
  const useImportProductsTableData = (
    _fields: string,
    query: ConfigurableTableQuery,
  ): ConfigurableTableData<ImportProduct> => {
    const { data, isLoading, isError, error, refetch } =
      useImportProducts(
        importRecord.id,
        toListProductsQuery(query),
        importRecord.status === "running",
      )

    return {
      data: data?.import_products,
      count: data?.count,
      isLoading,
      isError,
      error,
      refetch,
    }
  }

  return createTableAdapter<ImportProduct>({
    entity: IMPORT_PRODUCT_VIEW_ENTITY,
    entityName: "Products",
    queryPrefix: IMPORT_PRODUCTS_QUERY_PREFIX,
    pageSize: 50,
    filters,
    enableSearch: false,
    enableRowSelection: editable,
    commands: editable ? commands : undefined,
    getColumns: () => createImportProductColumns(importRecord, started),
    useData: useImportProductsTableData,
    getRowHref,
    emptyState: {
      empty: {
        heading:
          importRecord.status === "mapping"
            ? "Map the required fields"
            : "No products",
        description:
          importRecord.status === "mapping"
            ? "The preview appears once every required field is mapped."
            : "There are no products to display.",
      },
      filtered: {
        heading: "No matching products",
        description: "Try changing the filters.",
      },
    },
  })
}
