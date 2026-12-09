import { useEffect, useRef } from "react"
import { useSearchParams } from "react-router-dom"

import {
  deleteViewParams,
  getQueryParamKey,
  writeViewParams,
} from "../lib/query-params"
import type { ViewConfiguration } from "../types"

type UseViewUrlSyncOptions = {
  activeView: ViewConfiguration | null
  /** Sync waits until both the columns and the active view have loaded. */
  isReady: boolean
  prefix: string
  filterIds: string[]
}

/**
 * Keeps the URL (the source of truth for search, sort and filters) in step
 * with the active saved view:
 * - On first load the view seeds only params the URL does not already have,
 *   so refreshes and deep links keep their own state.
 * - On a view switch the view's params replace the previous ones; pagination
 *   size is kept and the page resets.
 */
export const useViewUrlSync = ({
  activeView,
  isReady,
  prefix,
  filterIds,
}: UseViewUrlSyncOptions) => {
  const [searchParams, setSearchParams] = useSearchParams()
  const previousViewIdRef = useRef<string | null | undefined>(undefined)
  const initialSeedDoneRef = useRef(false)
  const seedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (seedTimeoutRef.current) {
        clearTimeout(seedTimeoutRef.current)
      }
    },
    []
  )

  useEffect(() => {
    if (!isReady) {
      return
    }

    const currentViewId = activeView?.id ?? null
    const previousViewId = previousViewIdRef.current
    previousViewIdRef.current = currentViewId

    const isViewChange =
      initialSeedDoneRef.current && previousViewId !== currentViewId

    if (isViewChange) {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        deleteViewParams(next, { prefix, filterIds })
        next.delete(getQueryParamKey("offset", prefix))

        if (activeView) {
          writeViewParams(next, activeView.configuration, prefix)
        }

        return next
      })
      return
    }

    if (initialSeedDoneRef.current) {
      return
    }

    const viewFilterIds = Object.keys(activeView?.configuration.filters ?? {})
    const hasUrlConfig = [
      "order",
      "q",
      ...filterIds,
      ...viewFilterIds,
    ].some((key) => searchParams.get(getQueryParamKey(key, prefix)) !== null)

    const configuration = activeView?.configuration
    const hasViewConfig = Boolean(
      configuration &&
        (configuration.sorting ||
          configuration.search ||
          Object.keys(configuration.filters ?? {}).length)
    )

    if (hasUrlConfig || !configuration || !hasViewConfig) {
      initialSeedDoneRef.current = true
      return
    }

    // Defer to the next tick so this write lands after any other
    // setSearchParams in the same commit (e.g. a hidden native table seeding
    // its own params); otherwise the last navigate would drop ours. The seed
    // is confirmed on the next run through `hasUrlConfig`.
    if (seedTimeoutRef.current) {
      clearTimeout(seedTimeoutRef.current)
    }

    seedTimeoutRef.current = setTimeout(() => {
      seedTimeoutRef.current = null

      if (initialSeedDoneRef.current) {
        return
      }

      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        writeViewParams(next, configuration, prefix, true)
        return next
      })
    }, 0)
  }, [activeView, isReady, prefix, filterIds, searchParams, setSearchParams])
}
