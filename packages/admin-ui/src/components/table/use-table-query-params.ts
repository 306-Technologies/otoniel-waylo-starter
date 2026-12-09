import { useCallback, useEffect, useMemo } from "react"
import { useSearchParams } from "react-router-dom"

type UseTableQueryParamsOptions = {
  /**
   * Namespace for every param this table owns. Required when more than one
   * table shares a route, otherwise they overwrite each other's page and search.
   */
  prefix?: string
  pageSize?: number
  /** Filter keys this table owns, so a filter change can reset the page. */
  filterKeys?: string[]
  defaultOrder?: string
}

export type TableQueryParams = {
  pagination: { pageIndex: number; pageSize: number }
  /** Server params — spread straight into the list query. */
  query: { limit: number; offset: number; q?: string; order?: string }
  search: string
  order?: string
  filters: Record<string, string>
  setPage: (pageIndex: number) => void
  setSearch: (value: string) => void
  setOrder: (value: string | undefined) => void
  setFilter: (key: string, value: string | undefined) => void
}

const DEFAULT_PAGE_SIZE = 20

export const useTableQueryParams = ({
  prefix,
  pageSize = DEFAULT_PAGE_SIZE,
  filterKeys = [],
  defaultOrder,
}: UseTableQueryParamsOptions = {}): TableQueryParams => {
  const [searchParams, setSearchParams] = useSearchParams()

  const key = useCallback(
    (name: string) => (prefix ? `${prefix}_${name}` : name),
    [prefix]
  )

  const search = searchParams.get(key("q")) ?? ""
  const order = searchParams.get(key("order")) ?? defaultOrder

  const rawOffset = Number(searchParams.get(key("offset")) ?? "0")
  // Snap to a page boundary — a hand-edited offset that is not a multiple of
  // pageSize would otherwise produce a fractional pageIndex.
  const offset =
    Number.isFinite(rawOffset) && rawOffset > 0
      ? Math.floor(rawOffset / pageSize) * pageSize
      : 0

  const filters = useMemo(() => {
    const result: Record<string, string> = {}
    for (const filterKey of filterKeys) {
      const value = searchParams.get(key(filterKey))
      if (value) {
        result[filterKey] = value
      }
    }
    return result
  }, [filterKeys, key, searchParams])

  const update = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      setSearchParams(
        (prev) => {
          const params = new URLSearchParams(prev)
          mutate(params)
          return params
        },
        { replace: true }
      )
    },
    [setSearchParams]
  )

  const setPage = useCallback(
    (pageIndex: number) => {
      update((params) => {
        if (pageIndex <= 0) {
          params.delete(key("offset"))
        } else {
          params.set(key("offset"), String(pageIndex * pageSize))
        }
      })
    },
    [key, pageSize, update]
  )

  // Search, sort, and filter all change which rows match, so the current page
  // may no longer exist. Reset to the first page on each.
  const setSearch = useCallback(
    (value: string) => {
      update((params) => {
        if (value) {
          params.set(key("q"), value)
        } else {
          params.delete(key("q"))
        }
        params.delete(key("offset"))
      })
    },
    [key, update]
  )

  const setOrder = useCallback(
    (value: string | undefined) => {
      update((params) => {
        if (value) {
          params.set(key("order"), value)
        } else {
          params.delete(key("order"))
        }
        params.delete(key("offset"))
      })
    },
    [key, update]
  )

  const setFilter = useCallback(
    (filterKey: string, value: string | undefined) => {
      update((params) => {
        if (value) {
          params.set(key(filterKey), value)
        } else {
          params.delete(key(filterKey))
        }
        params.delete(key("offset"))
      })
    },
    [key, update]
  )

  return {
    pagination: { pageIndex: offset / pageSize, pageSize },
    query: {
      limit: pageSize,
      offset,
      q: search || undefined,
      order,
    },
    search,
    order,
    filters,
    setPage,
    setSearch,
    setOrder,
    setFilter,
  }
}

type UseClampTableOffsetOptions = {
  /** Total matching rows from the server; `undefined` while loading. */
  count: number | undefined
  pageSize?: number
  prefix?: string
}

/**
 * Call after the list query has resolved. An offset past the end returns zero
 * rows under a non-zero total, which reads as "of 151" over an empty table —
 * rewrite the URL so the refetch lands on the last page that has rows.
 */
export const useClampTableOffset = ({
  count,
  pageSize = DEFAULT_PAGE_SIZE,
  prefix,
}: UseClampTableOffsetOptions) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const offsetKey = prefix ? `${prefix}_offset` : "offset"
  const offset = Number(searchParams.get(offsetKey) ?? "0")

  const lastOffset =
    count && count > 0 ? (Math.ceil(count / pageSize) - 1) * pageSize : 0
  const isPastEnd = count !== undefined && count > 0 && offset > lastOffset

  useEffect(() => {
    if (!isPastEnd) return

    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev)
        params.set(offsetKey, String(lastOffset))
        return params
      },
      { replace: true }
    )
  }, [isPastEnd, lastOffset, offsetKey, setSearchParams])
}
