import { toast } from "@medusajs/ui"

import { TABLE_LABELS } from "../constants"
import {
  useActiveViewConfiguration,
  useCreateViewConfiguration,
  useDeleteViewConfiguration,
  useSetActiveViewConfiguration,
  useUpdateViewConfiguration,
  useViewConfigurationList,
} from "./api/views"

const VIEW_LIST_QUERY = { limit: 100 }

const showError = (error: Error, fallback: string) => {
  toast.error(error.message || fallback)
}

/**
 * Saved views for one view key: the list, the user's active view, and the
 * create/activate mutations. All state lives server side.
 */
export const useViewConfigurations = (
  viewKey: string,
  options?: { enabled?: boolean }
) => {
  const enabled = (options?.enabled ?? true) && Boolean(viewKey)

  const listQuery = useViewConfigurationList(viewKey, VIEW_LIST_QUERY, {
    enabled,
  })
  const activeQuery = useActiveViewConfiguration(viewKey, { enabled })

  const createView = useCreateViewConfiguration(viewKey, {
    onSuccess: () => {
      toast.success(TABLE_LABELS.toasts.created)
    },
    onError: (error) => showError(error, TABLE_LABELS.toasts.createFailed),
  })

  const setActiveView = useSetActiveViewConfiguration(viewKey, {
    onError: (error) => showError(error, TABLE_LABELS.toasts.activeFailed),
  })

  return {
    views: listQuery.data?.view_configurations ?? [],
    isLoadingViews: listQuery.isLoading,
    activeView: activeQuery.data?.view_configuration ?? null,
    isActiveViewLoaded: activeQuery.isSuccess,
    createView,
    setActiveView,
  }
}

/** Update and delete mutations for saved views of one view key. */
export const useViewConfigurationMutations = (
  viewKey: string,
  viewId: string
) => {
  const updateView = useUpdateViewConfiguration(viewKey, viewId, {
    onSuccess: () => {
      toast.success(TABLE_LABELS.toasts.updated)
    },
    onError: (error) => showError(error, TABLE_LABELS.toasts.updateFailed),
  })

  const deleteView = useDeleteViewConfiguration(viewKey, {
    onSuccess: () => {
      toast.success(TABLE_LABELS.toasts.deleted)
    },
    onError: (error) => showError(error, TABLE_LABELS.toasts.deleteFailed),
  })

  return { updateView, deleteView }
}
