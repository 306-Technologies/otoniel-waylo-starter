import {
  createTableAdapter,
  toStringList,
  type ConfigurableTableData,
  type ConfigurableTableQuery,
} from "@waylo-commerce/admin-ui"
import { useQuotes } from "../queries"
import { isQuoteStatus } from "../quote-status"
import type { AdminQuote, ListQuotesQuery } from "../types"
import { createQuoteColumns } from "./columns"
import { quoteFilters } from "./filters"

/** Matches `src/api/admin/views/quotes/columns`. */
const QUOTE_VIEW_ENTITY = "quotes"

// The list route takes `status` as repeated keys, not comma-joined, so this
// maps the query itself instead of using `toListParams`. The route has no
// default order, so newest first is sent unless the table sorts otherwise.
const toListQuotesQuery = (query: ConfigurableTableQuery): ListQuotesQuery => {
  const status = toStringList(query.status)?.filter(isQuoteStatus)

  return {
    limit: query.limit,
    offset: query.offset,
    order: query.order ?? "-created_at",
    ...(status?.length ? { status } : {}),
  }
}

const useQuoteTableData = (
  _fields: string,
  query: ConfigurableTableQuery,
): ConfigurableTableData<AdminQuote> => {
  const { data, isLoading, isError, error, refetch } = useQuotes(
    toListQuotesQuery(query),
  )

  return {
    data: data?.quotes,
    count: data?.count,
    isLoading,
    isError,
    error,
    refetch,
  }
}

export const quotesTableAdapter = createTableAdapter<AdminQuote>({
  entity: QUOTE_VIEW_ENTITY,
  entityName: "Quotes",
  filters: quoteFilters,
  getColumns: () => createQuoteColumns(),
  useData: useQuoteTableData,
  getRowHref: (quote) => `/quotes/${quote.id}`,
  // The list route doesn't accept `q`.
  enableSearch: false,
  // The list route allows at most 100 per page.
  maxPageSize: 100,
  emptyState: {
    empty: {
      heading: "No quotes",
      description: "There are no quotes to display.",
    },
    filtered: {
      heading: "No results",
      description: "Try changing the filters.",
    },
  },
})
