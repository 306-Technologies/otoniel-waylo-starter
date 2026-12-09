import type { AdminApiComponents, AdminApiOperations } from "@waylo-commerce/types"

type Schemas = AdminApiComponents["schemas"]

export type Import = Schemas["Import"]
export type ImportStatus = Schemas["ImportStatus"]
export type ImportPlatform = Schemas["ImportPlatform"]
export type ImportProduct = Schemas["ImportProduct"]
export type ImportProductDetail = Schemas["ImportProductDetail"]
export type ImportProductAction = Schemas["ImportProductAction"]
export type ImportProductOutcome = Schemas["ImportProductOutcome"]
export type ImportFormat = Schemas["ImportFormat"]
export type ImportField = Schemas["ImportField"]
export type ImportMapping = Schemas["ImportMapping"]

export type ListImportsQuery = NonNullable<
  AdminApiOperations["listAdminImports"]["parameters"]["query"]
>
export type ListImportsResponse =
  AdminApiOperations["listAdminImports"]["responses"]["200"]["content"]["application/json"]
export type ListImportProductsQuery = NonNullable<
  AdminApiOperations["listAdminImportProducts"]["parameters"]["query"]
>
export type ListImportProductsResponse =
  AdminApiOperations["listAdminImportProducts"]["responses"]["200"]["content"]["application/json"]
export type ImportResponse = { import: Import }
export type ImportProductResponse = { import_product: ImportProductDetail }
export type RemoveImportProductsResponse =
  AdminApiOperations["removeAdminImportProducts"]["responses"]["200"]["content"]["application/json"]

export type NewImport = {
  file: File
  platform: ImportPlatform
  currency_code: string
  sales_channel_id: string
  stock_location_id?: string
  image_base_url?: string
  mapping?: ImportMapping
}
