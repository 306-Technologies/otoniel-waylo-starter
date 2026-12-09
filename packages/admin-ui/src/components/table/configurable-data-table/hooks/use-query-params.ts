import { useMemo } from "react"
import { useSearchParams } from "react-router-dom"

import { getQueryParamKey } from "../lib/query-params"

export type QueryParams<T extends string> = Record<T, string | undefined>

/** Reads `keys` from the URL, namespaced by `prefix` when one is set. */
export function useQueryParams<T extends string>(
  keys: T[],
  prefix?: string
): QueryParams<T> {
  const [params] = useSearchParams()
  const serializedKeys = keys.join(",")

  return useMemo(() => {
    const result: Partial<QueryParams<T>> = {}

    keys.forEach((key) => {
      result[key] = params.get(getQueryParamKey(key, prefix)) ?? undefined
    })

    return result as QueryParams<T>
    // `keys` is compared by content; callers build it inline every render.
  }, [params, prefix, serializedKeys])
}
