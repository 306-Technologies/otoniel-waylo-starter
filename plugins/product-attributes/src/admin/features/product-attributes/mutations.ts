import { useMutation, useQueryClient } from "@tanstack/react-query"
import { productAttributesApi } from "./api"
import { productAttributeKeys } from "./query-keys"
import type {
  CreateProductAttribute,
  CreateProductAttributeOption,
  SetProductAttributeValues,
  UpdateProductAttribute,
  UpdateProductAttributeOption,
} from "./types"

// Attribute and option changes can change what any product's values show.
const useInvalidateAttribute = () => {
  const queryClient = useQueryClient()
  return (id?: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: productAttributeKeys.lists() }),
      ...(id ? [queryClient.invalidateQueries({ queryKey: productAttributeKeys.detail(id) })] : []),
      queryClient.invalidateQueries({ queryKey: [...productAttributeKeys.all, "product-values"] }),
    ])
}

export function useCreateProductAttribute() {
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: (body: CreateProductAttribute) => productAttributesApi.create(body),
    onSuccess: () => invalidate(),
  })
}

export function useUpdateProductAttribute(id: string) {
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: (body: UpdateProductAttribute) => productAttributesApi.update(id, body),
    onSuccess: () => invalidate(id),
  })
}

export function useDeleteProductAttribute(id: string) {
  const queryClient = useQueryClient()
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: () => productAttributesApi.delete(id),
    onSuccess: async () => {
      queryClient.removeQueries({ queryKey: productAttributeKeys.detail(id) })
      await invalidate()
    },
  })
}

export function useCreateProductAttributeOption(id: string) {
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: (body: CreateProductAttributeOption) => productAttributesApi.createOption(id, body),
    onSuccess: () => invalidate(id),
  })
}

export function useUpdateProductAttributeOption(id: string, optionId: string) {
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: (body: UpdateProductAttributeOption) => productAttributesApi.updateOption(id, optionId, body),
    onSuccess: () => invalidate(id),
  })
}

export function useDeleteProductAttributeOption(id: string) {
  const invalidate = useInvalidateAttribute()
  return useMutation({
    mutationFn: (optionId: string) => productAttributesApi.deleteOption(id, optionId),
    onSuccess: () => invalidate(id),
  })
}

export function useSetProductAttributeValues(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: SetProductAttributeValues) => productAttributesApi.setProductValues(productId, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: productAttributeKeys.productValues(productId) }),
  })
}
