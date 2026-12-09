import {
  createTableAdapter,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useProductAttributes } from "../queries"
import type { ProductAttribute } from "../types"
import { createAttributeColumns } from "./attribute-columns"

/** Matches `src/api/admin/views/product-attributes/columns`. */
const PRODUCT_ATTRIBUTE_VIEW_ENTITY = "product-attributes"

const useAttributeTableData = (
  _fields: string,
  query: ConfigurableTableQuery
): ConfigurableTableData<ProductAttribute> => {
  const { data, isLoading, isError, error, refetch } = useProductAttributes({
    limit: query.limit,
    offset: query.offset,
    ...(query.q ? { q: query.q } : {}),
    ...(query.order ? { order: query.order } : {}),
  })

  return {
    data: data?.product_attributes,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const attributesTableAdapter = createTableAdapter<ProductAttribute>({
  entity: PRODUCT_ATTRIBUTE_VIEW_ENTITY,
  entityName: "Product attributes",
  enableSearch: true,
  getColumns: () => createAttributeColumns(),
  useData: useAttributeTableData,
  getRowHref: (attribute) => `/settings/product-attributes/${attribute.id}`,
  emptyState: {
    empty: {
      heading: "No product attributes",
      description: "There are no product attributes to display.",
    },
  },
})
