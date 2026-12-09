import type { FetchError } from "@medusajs/js-sdk"
import type { HttpTypes } from "@medusajs/types"
import {
  useMutation,
  useQuery,
  useQueryClient,
  type UseMutationOptions,
} from "@tanstack/react-query"

import { getSdk } from "../../lib/sdk"
import type { ActiveViewConfigurationResponse } from "../../types"
import { viewsQueryKeys } from "./query-keys"

type QueryToggle = { enabled?: boolean }

export const useEntityColumns = (entity: string, options?: QueryToggle) => {
  const { data, ...rest } = useQuery<
    HttpTypes.AdminViewsEntityColumnsResponse,
    FetchError
  >({
    queryFn: () => getSdk().admin.views.columns(entity),
    queryKey: viewsQueryKeys.columns(entity),
    ...options,
  })

  return { columns: data?.columns, ...rest }
}

export const useViewConfigurationList = (
  entity: string,
  query: HttpTypes.AdminGetViewConfigurationsParams,
  options?: QueryToggle
) =>
  useQuery<HttpTypes.AdminViewConfigurationListResponse, FetchError>({
    queryFn: () => getSdk().admin.views.listConfigurations(entity, query),
    queryKey: viewsQueryKeys.configurations(entity, query),
    ...options,
  })

export const useActiveViewConfiguration = (
  entity: string,
  options?: QueryToggle
) =>
  useQuery<ActiveViewConfigurationResponse, FetchError>({
    queryFn: () => getSdk().admin.views.retrieveActiveConfiguration(entity),
    queryKey: viewsQueryKeys.active(entity),
    ...options,
  })

export const useCreateViewConfiguration = (
  entity: string,
  options?: UseMutationOptions<
    HttpTypes.AdminViewConfigurationResponse,
    FetchError,
    HttpTypes.AdminCreateViewConfiguration
  >
) => {
  const queryClient = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: (payload: HttpTypes.AdminCreateViewConfiguration) =>
      getSdk().admin.views.createConfiguration(entity, payload),
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.configurations(entity),
        }),
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.active(entity),
        }),
      ])
      options?.onSuccess?.(...args)
    },
  })
}

export const useUpdateViewConfiguration = (
  entity: string,
  id: string,
  options?: UseMutationOptions<
    HttpTypes.AdminViewConfigurationResponse,
    FetchError,
    HttpTypes.AdminUpdateViewConfiguration
  >
) => {
  const queryClient = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: (payload: HttpTypes.AdminUpdateViewConfiguration) =>
      getSdk().admin.views.updateConfiguration(entity, id, payload),
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.configurations(entity),
        }),
        queryClient.invalidateQueries({ queryKey: viewsQueryKeys.detail(id) }),
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.active(entity),
        }),
      ])
      options?.onSuccess?.(...args)
    },
  })
}

export const useDeleteViewConfiguration = (
  entity: string,
  options?: UseMutationOptions<
    HttpTypes.AdminViewConfigurationDeleteResponse,
    FetchError,
    string
  >
) => {
  const queryClient = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: (id: string) =>
      getSdk().admin.views.deleteConfiguration(entity, id),
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.configurations(entity),
        }),
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.active(entity),
        }),
      ])
      options?.onSuccess?.(...args)
    },
  })
}

export const useSetActiveViewConfiguration = (
  entity: string,
  options?: UseMutationOptions<{ success: boolean }, FetchError, string | null>
) => {
  const queryClient = useQueryClient()

  return useMutation({
    ...options,
    mutationFn: (viewConfigurationId: string | null) =>
      getSdk().admin.views.setActiveConfiguration(entity, {
        view_configuration_id: viewConfigurationId,
      }),
    onSuccess: async (...args) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.active(entity),
        }),
        queryClient.invalidateQueries({
          queryKey: viewsQueryKeys.configurations(entity),
        }),
      ])
      options?.onSuccess?.(...args)
    },
  })
}
