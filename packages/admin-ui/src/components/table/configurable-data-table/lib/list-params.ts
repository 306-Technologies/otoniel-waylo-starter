import { serializeFiltering } from "../../serialize-filtering"
import type { ConfigurableTableQuery } from "../types"

export type ListParams = {
  limit: number
  offset: number
  q?: string
  order?: string
} & Record<string, string | number>

/**
 * Flattens the table query into the params most plugin list routes accept:
 * pagination, search, sort, and the given filters serialised by
 * `serializeFiltering` (lists comma-joined, date ranges JSON). `fields` is
 * dropped; plugin routes use fixed projections.
 */
export const toListParams = (
  query: ConfigurableTableQuery,
  filterIds: readonly string[],
  defaults: { order?: string } = {}
): ListParams => {
  const filters = Object.fromEntries(
    filterIds
      .filter((id) => query[id] !== undefined)
      .map((id) => [id, query[id]])
  )
  const order = query.order ?? defaults.order

  return {
    ...serializeFiltering(filters),
    limit: query.limit,
    offset: query.offset,
    ...(query.q ? { q: query.q } : {}),
    ...(order ? { order } : {}),
  }
}

/** Reads a multi-select filter value from the table query as a string list. */
export const toStringList = (value: unknown): string[] | undefined => {
  const values = (Array.isArray(value) ? value : [value]).filter(
    (item): item is string => typeof item === "string" && item.length > 0
  )

  return values.length ? values : undefined
}
