import type {
  DataTableFilteringState,
  DataTablePaginationState,
  DataTableSortingState,
} from "@medusajs/ui"
import type { FilterValues, SortingState, ViewConfiguration } from "../types"

export const getQueryParamKey = (key: string, prefix?: string) =>
  prefix ? `${prefix}_${key}` : key

export const transformSortingState = (value: DataTableSortingState) =>
  value.desc ? `-${value.id}` : value.id

export const parseSortingState = (value: string): SortingState =>
  value.startsWith("-")
    ? { id: value.slice(1), desc: true }
    : { id: value, desc: false }

export const transformPaginationState = (value: DataTablePaginationState) =>
  value.pageIndex * value.pageSize

export const parsePaginationState = (
  value: string,
  pageSize: number
): DataTablePaginationState => ({
  pageIndex: Math.floor(parseInt(value, 10) / pageSize),
  pageSize,
})

/** Parses a JSON-encoded URL filter value, keeping the raw string otherwise. */
export const parseFilterParam = (value: string): unknown => {
  try {
    return JSON.parse(value)
  } catch {
    return value
  }
}

export const parseFilterState = (
  filterIds: string[],
  values: Record<string, string | undefined>
): DataTableFilteringState => {
  const filters: DataTableFilteringState = {}

  for (const id of filterIds) {
    const value = values[id]

    if (value !== undefined) {
      filters[id] = parseFilterParam(value)
    }
  }

  return filters
}

type ViewParamKeys = {
  prefix: string
  filterIds: string[]
}

/**
 * Removes the params a saved view owns (search, sort, filters) while keeping
 * pagination, so switching views or clearing changes never resets the page
 * size. Without a prefix only known keys are touched, so other tables' params
 * on the same route survive.
 */
export const deleteViewParams = (
  params: URLSearchParams,
  { prefix, filterIds }: ViewParamKeys
) => {
  const offsetKey = getQueryParamKey("offset", prefix)
  const limitKey = getQueryParamKey("limit", prefix)

  const keysToDelete = Array.from(params.keys()).filter((key) => {
    if (key === offsetKey || key === limitKey) {
      return false
    }

    if (prefix) {
      return key.startsWith(`${prefix}_`)
    }

    return key === "q" || key === "order" || filterIds.includes(key)
  })

  keysToDelete.forEach((key) => params.delete(key))
}

/**
 * Writes a saved view's search, sort and filters into the URL. With
 * `onlyMissing`, values already in the URL win (used for the initial seed so
 * a deep link or refresh keeps its own state).
 */
export const writeViewParams = (
  params: URLSearchParams,
  configuration: ViewConfiguration["configuration"],
  prefix: string,
  onlyMissing = false
) => {
  const setParam = (key: string, value: string) => {
    if (onlyMissing && params.has(key)) {
      return
    }

    params.set(key, value)
  }

  const filters: FilterValues = configuration.filters ?? {}

  Object.entries(filters).forEach(([key, value]) => {
    setParam(getQueryParamKey(key, prefix), JSON.stringify(value))
  })

  if (configuration.sorting) {
    setParam(
      getQueryParamKey("order", prefix),
      transformSortingState(configuration.sorting)
    )
  }

  if (configuration.search) {
    setParam(getQueryParamKey("q", prefix), configuration.search)
  }
}
