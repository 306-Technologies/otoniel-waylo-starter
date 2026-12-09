import type {
  DataTableFilteringState,
  DataTablePaginationState,
  DataTableSortingState,
} from "@medusajs/ui"
import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"

import {
  getQueryParamKey,
  parseFilterState,
  parsePaginationState,
  parseSortingState,
  transformPaginationState,
  transformSortingState,
} from "../lib/query-params"
import { useDebouncedSearch } from "./use-debounced-search"
import { useQueryParams } from "./use-query-params"

type UseDataTableUrlStateOptions = {
  prefix: string
  filterIds: string[]
  pageSize: number
  searchDebounceMs: number
}

/**
 * Pagination, search, sorting and filters for a DataTable, all stored in the
 * URL. Any search, sort or filter change returns to the first page.
 */
export const useDataTableUrlState = ({
  prefix,
  filterIds,
  pageSize,
  searchDebounceMs,
}: UseDataTableUrlStateOptions) => {
  const [, setSearchParams] = useSearchParams()
  const { offset, order, q, ...filterParams } = useQueryParams(
    ["offset", "order", "q", ...filterIds],
    prefix
  )

  const updateParams = useCallback(
    (update: (params: URLSearchParams) => void, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        update(next)

        if (resetPage) {
          next.delete(getQueryParamKey("offset", prefix))
        }

        return next
      })
    },
    [prefix, setSearchParams]
  )

  const setParam = useCallback(
    (params: URLSearchParams, key: string, value: string | undefined) => {
      const prefixedKey = getQueryParamKey(key, prefix)

      if (value) {
        params.set(prefixedKey, value)
      } else {
        params.delete(prefixedKey)
      }
    },
    [prefix]
  )

  const commitSearch = useCallback(
    (value: string) => updateParams((params) => setParam(params, "q", value)),
    [setParam, updateParams]
  )

  const search = useDebouncedSearch(q ?? "", commitSearch, searchDebounceMs)

  const pagination = useMemo<DataTablePaginationState>(
    () =>
      offset ? parsePaginationState(offset, pageSize) : { pageIndex: 0, pageSize },
    [offset, pageSize]
  )

  const onPaginationChange = (value: DataTablePaginationState) =>
    updateParams(
      (params) =>
        setParam(
          params,
          "offset",
          value.pageIndex ? String(transformPaginationState(value)) : undefined
        ),
      false
    )

  const sorting = useMemo<DataTableSortingState | null>(
    () => (order ? parseSortingState(order) : null),
    [order]
  )

  const onSortingChange = (value: DataTableSortingState | null) =>
    updateParams((params) =>
      setParam(params, "order", value ? transformSortingState(value) : undefined)
    )

  const filtering = useMemo<DataTableFilteringState>(
    () => parseFilterState(filterIds, filterParams),
    [filterIds, JSON.stringify(filterParams)]
  )

  const onFilteringChange = (value: DataTableFilteringState) =>
    updateParams((params) => {
      filterIds.forEach((id) => {
        const filterValue = value[id]
        setParam(
          params,
          id,
          filterValue === undefined ? undefined : JSON.stringify(filterValue)
        )
      })
    })

  return {
    pagination,
    onPaginationChange,
    sorting,
    onSortingChange,
    filtering,
    onFilteringChange,
    searchInput: search.input,
    onSearchChange: search.setInput,
    isSearchPending: search.isPending,
  }
}
