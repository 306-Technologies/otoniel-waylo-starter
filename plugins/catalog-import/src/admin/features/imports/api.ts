import { sdk } from "../../lib/sdk"
import type {
  ImportFormat,
  ImportMapping,
  ImportProductResponse,
  ImportResponse,
  ListImportProductsQuery,
  ListImportProductsResponse,
  ListImportsQuery,
  ListImportsResponse,
  NewImport,
  RemoveImportProductsResponse,
} from "./types"

const upload = (input: NewImport) => {
  const form = new FormData()
  form.append("file", input.file)
  form.append("platform", input.platform)
  form.append("currency_code", input.currency_code)
  form.append("sales_channel_id", input.sales_channel_id)
  if (input.stock_location_id) {
    form.append("stock_location_id", input.stock_location_id)
  }
  if (input.image_base_url) {
    form.append("image_base_url", input.image_base_url)
  }
  if (input.mapping) {
    form.append("mapping", JSON.stringify(input.mapping))
  }
  // A null content type lets the browser set the multipart boundary, as the SDK's own upload does.
  return sdk.client.fetch<ImportResponse>("/admin/imports", {
    method: "POST",
    headers: { "content-type": null },
    body: form,
  })
}

export const importsApi = {
  list: (query: ListImportsQuery) =>
    sdk.client.fetch<ListImportsResponse>("/admin/imports", { query }),
  retrieve: (id: string) => sdk.client.fetch<ImportResponse>(`/admin/imports/${id}`),
  products: (id: string, query: ListImportProductsQuery) =>
    sdk.client.fetch<ListImportProductsResponse>(`/admin/imports/${id}/products`, { query }),
  product: (id: string, productId: string) =>
    sdk.client.fetch<ImportProductResponse>(`/admin/imports/${id}/products/${productId}`),
  removeProducts: (id: string, ids: string[]) =>
    sdk.client.fetch<RemoveImportProductsResponse>(`/admin/imports/${id}/products/remove`, {
      method: "POST",
      body: { ids },
    }),
  formats: () => sdk.client.fetch<{ formats: ImportFormat[] }>("/admin/imports/formats"),
  create: upload,
  updateMapping: (id: string, mapping: ImportMapping) =>
    sdk.client.fetch<ImportResponse>(`/admin/imports/${id}/mapping`, {
      method: "POST",
      body: { mapping },
    }),
  confirm: (id: string) =>
    sdk.client.fetch<ImportResponse>(`/admin/imports/${id}/confirm`, { method: "POST" }),
  cancel: (id: string) =>
    sdk.client.fetch<ImportResponse>(`/admin/imports/${id}/cancel`, { method: "POST" }),
  delete: (id: string) =>
    sdk.client.fetch<{ id: string; deleted: true }>(`/admin/imports/${id}`, { method: "DELETE" }),
  template: () =>
    sdk.client.fetch<Response>("/admin/imports/template", { headers: { accept: "text/csv" } }),
}
