import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from "../constants"
import { getQueryParamKey } from "../lib/query-params"

type PageSizeOption = (typeof PAGE_SIZE_OPTIONS)[number]

const isPageSizeOption = (value: number): value is PageSizeOption =>
  PAGE_SIZE_OPTIONS.some((option) => option === value)

/**
 * Page size from the URL `limit`, falling back to the table's default. Only
 * the shared options up to `maxPageSize` are accepted.
 */
export const usePageSize = (
  prefix: string,
  defaultPageSize: number,
  maxPageSize?: number
) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const limitKey = getQueryParamKey("limit", prefix)
  const fromUrl = Number(searchParams.get(limitKey))

  const options = PAGE_SIZE_OPTIONS.filter(
    (option) => maxPageSize === undefined || option <= maxPageSize
  )
  const isAllowed = (value: number) =>
    isPageSizeOption(value) && options.some((option) => option === value)

  const pageSize = isAllowed(fromUrl)
    ? fromUrl
    : isAllowed(defaultPageSize)
      ? defaultPageSize
      : DEFAULT_PAGE_SIZE

  const setPageSize = useCallback(
    (next: number) => {
      if (!isPageSizeOption(next)) {
        return
      }

      setSearchParams((prev) => {
        const params = new URLSearchParams(prev)
        params.set(limitKey, String(next))
        params.delete(getQueryParamKey("offset", prefix))
        return params
      })
    },
    [limitKey, prefix, setSearchParams]
  )

  return { pageSize, setPageSize, options }
}
