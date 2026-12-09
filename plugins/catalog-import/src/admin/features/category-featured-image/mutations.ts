import { useMutation, useQueryClient } from "@tanstack/react-query"
import { categoryFeaturedImageApi } from "./api"

// The dashboard keeps categories under this key; refreshing it updates the
// category page the widget sits on.
const DASHBOARD_CATEGORIES_KEY = ["categories"] as const

function useRefreshCategory() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: DASHBOARD_CATEGORIES_KEY })
}

export function useSetCategoryFeaturedImage(categoryId: string) {
  const refresh = useRefreshCategory()
  return useMutation({
    mutationFn: (file: File) => categoryFeaturedImageApi.set(categoryId, file),
    onSuccess: refresh,
  })
}

export function useRemoveCategoryFeaturedImage(categoryId: string) {
  const refresh = useRefreshCategory()
  return useMutation({
    mutationFn: () => categoryFeaturedImageApi.remove(categoryId),
    onSuccess: refresh,
  })
}
