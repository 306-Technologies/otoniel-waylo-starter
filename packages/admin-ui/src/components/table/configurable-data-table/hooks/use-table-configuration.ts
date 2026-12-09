import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams } from "react-router-dom"

import {
  getInitialColumnOrder,
  type GetDefaultVisible,
} from "../lib/column-defaults"
import { hasConfigurationChanged } from "../lib/configuration-diff"
import { calculateRequiredFields } from "../lib/field-utils"
import {
  deleteViewParams,
  parseFilterParam,
  parseSortingState,
  writeViewParams,
} from "../lib/query-params"
import type { FilterValues, TableConfiguration } from "../types"
import { useEntityColumns } from "./api/views"
import { useColumnState } from "./use-column-state"
import { useQueryParams } from "./use-query-params"
import {
  useViewConfigurationMutations,
  useViewConfigurations,
} from "./use-view-configurations"
import { useViewUrlSync } from "./use-view-url-sync"

const CHANGE_DETECTION_DEBOUNCE_MS = 50

type UseTableConfigurationOptions = {
  entity: string
  viewKey: string
  queryPrefix: string
  filterIds: string[]
  enableViewConfiguration: boolean
  getDefaultVisible?: GetDefaultVisible
}

export function useTableConfiguration({
  entity,
  viewKey,
  queryPrefix,
  filterIds,
  enableViewConfiguration,
  getDefaultVisible,
}: UseTableConfigurationOptions) {
  const [, setSearchParams] = useSearchParams()

  const { activeView, isActiveViewLoaded, createView, setActiveView } =
    useViewConfigurations(viewKey, { enabled: enableViewConfiguration })
  const { updateView } = useViewConfigurationMutations(
    viewKey,
    activeView?.id ?? ""
  )

  const { columns: apiColumns, isLoading: isLoadingColumns } =
    useEntityColumns(entity, { enabled: enableViewConfiguration })

  const queryParams = useQueryParams(
    ["q", "order", "offset", "limit", ...filterIds],
    queryPrefix
  )

  const {
    visibleColumns,
    columnOrder,
    currentColumns,
    setColumnOrder,
    handleColumnVisibilityChange,
    applyView,
  } = useColumnState(apiColumns, getDefaultVisible)

  // Re-apply columns only when the view itself changes (id or saved
  // revision), not on every refetch, so unsaved column toggles survive.
  const activeViewRevision = activeView
    ? `${activeView.id}:${String(activeView.updated_at)}`
    : null

  useEffect(() => {
    if (apiColumns) {
      applyView(activeView, apiColumns)
    }
  }, [apiColumns, activeViewRevision, applyView])

  useViewUrlSync({
    activeView,
    isReady: Boolean(apiColumns) && isActiveViewLoaded,
    prefix: queryPrefix,
    filterIds,
  })

  const currentConfiguration = useMemo<TableConfiguration>(() => {
    const filters: FilterValues = {}

    filterIds.forEach((id) => {
      const value = queryParams[id]

      if (value !== undefined) {
        filters[id] = parseFilterParam(value)
      }
    })

    return {
      filters,
      sorting: queryParams.order ? parseSortingState(queryParams.order) : null,
      search: queryParams.q ?? "",
    }
  }, [filterIds, queryParams])

  const hasChanged = useMemo(
    () =>
      hasConfigurationChanged({
        current: currentConfiguration,
        visibleColumns,
        columnOrder,
        activeView,
        apiColumns,
        getDefaultVisible,
      }),
    [
      currentConfiguration,
      visibleColumns,
      columnOrder,
      activeView,
      apiColumns,
      getDefaultVisible,
    ]
  )

  // Column and URL state settle over a couple of renders after a view switch;
  // debouncing keeps the Save/Clear buttons from flickering.
  const [debouncedHasChanged, setDebouncedHasChanged] = useState(false)

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedHasChanged(hasChanged),
      CHANGE_DETECTION_DEBOUNCE_MS
    )

    return () => clearTimeout(timer)
  }, [hasChanged])

  const handleClearConfiguration = useCallback(() => {
    if (apiColumns) {
      applyView(activeView, apiColumns)
    }

    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      deleteViewParams(next, { prefix: queryPrefix, filterIds })

      if (activeView) {
        writeViewParams(next, activeView.configuration, queryPrefix)
      }

      return next
    })
  }, [activeView, apiColumns, applyView, filterIds, queryPrefix, setSearchParams])

  const requiredFields = useMemo(
    () => calculateRequiredFields(entity, apiColumns, visibleColumns),
    [entity, apiColumns, visibleColumns]
  )

  const defaultColumnOrder = useMemo(
    () => (apiColumns ? getInitialColumnOrder(apiColumns) : []),
    [apiColumns]
  )

  return {
    activeView,
    createView,
    updateView,
    setActiveView,
    visibleColumns,
    columnOrder: columnOrder.length ? columnOrder : defaultColumnOrder,
    currentColumns,
    setColumnOrder,
    handleColumnVisibilityChange,
    currentConfiguration,
    hasConfigurationChanged: debouncedHasChanged,
    handleClearConfiguration,
    apiColumns,
    isLoadingColumns: enableViewConfiguration && isLoadingColumns,
    queryParams,
    requiredFields,
  }
}
