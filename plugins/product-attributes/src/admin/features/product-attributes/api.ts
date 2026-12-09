import { sdk } from "../../lib/sdk"
import type {
  CreateProductAttribute,
  CreateProductAttributeOption,
  ListProductAttributesQuery,
  ListProductAttributesResponse,
  ProductAttributeOptionResponse,
  ProductAttributeResponse,
  ProductAttributeValuesResponse,
  SetProductAttributeValues,
  UpdateProductAttribute,
  UpdateProductAttributeOption,
} from "./types"

const path = (id: string) => `/admin/product-attributes/${encodeURIComponent(id)}`
const optionPath = (id: string, optionId: string) => `${path(id)}/options/${encodeURIComponent(optionId)}`
const valuesPath = (productId: string) => `/admin/products/${encodeURIComponent(productId)}/attribute-values`

export const productAttributesApi = {
  list: (query: ListProductAttributesQuery) =>
    sdk.client.fetch<ListProductAttributesResponse>("/admin/product-attributes", { query }),
  retrieve: (id: string) => sdk.client.fetch<ProductAttributeResponse>(path(id)),
  create: (body: CreateProductAttribute) =>
    sdk.client.fetch<ProductAttributeResponse>("/admin/product-attributes", { method: "POST", body }),
  update: (id: string, body: UpdateProductAttribute) =>
    sdk.client.fetch<ProductAttributeResponse>(path(id), { method: "POST", body }),
  delete: (id: string) => sdk.client.fetch<{ id: string; deleted: true }>(path(id), { method: "DELETE" }),
  createOption: (id: string, body: CreateProductAttributeOption) =>
    sdk.client.fetch<ProductAttributeOptionResponse>(`${path(id)}/options`, { method: "POST", body }),
  updateOption: (id: string, optionId: string, body: UpdateProductAttributeOption) =>
    sdk.client.fetch<ProductAttributeOptionResponse>(optionPath(id, optionId), { method: "POST", body }),
  deleteOption: (id: string, optionId: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(optionPath(id, optionId), { method: "DELETE" }),
  productValues: (productId: string) => sdk.client.fetch<ProductAttributeValuesResponse>(valuesPath(productId)),
  setProductValues: (productId: string, body: SetProductAttributeValues) =>
    sdk.client.fetch<ProductAttributeValuesResponse>(valuesPath(productId), { method: "POST", body }),
}
