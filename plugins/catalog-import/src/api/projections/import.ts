import type { MedusaContainer } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type {
  Import,
  ImportPlatform,
  ImportProduct,
  ImportProductAction,
  ImportProductDetail,
  ImportProductOutcome,
} from "@waylo-commerce/types"
import { IMPORT_MODULE } from "../../modules/catalog-import"
import type ImportModuleService from "../../modules/catalog-import/service"

type ImportRow = Awaited<ReturnType<ImportModuleService["listImports"]>>[number]
type ProductRow = Awaited<ReturnType<ImportModuleService["listImportProducts"]>>[number]

// The stored file is never read here. A row's product data is read only for one product at a time.
const IMPORT_FIELDS = [
  "id",
  "platform",
  "filename",
  "status",
  "columns",
  "mapping",
  "missing_fields",
  "currency_code",
  "stock_location_id",
  "sales_channel_id",
  "image_base_url",
  "counts",
  "created_at",
  "confirmed_at",
  "finished_at",
  "last_error",
]

const PRODUCT_FIELDS = [
  "id",
  "rows",
  "handle",
  "title",
  "skus",
  "variant_count",
  "price_range",
  "image_count",
  "categories",
  "action",
  "outcome",
  "reason",
  "product_id",
  "warnings",
]

const iso = (value: Date | string | null): string | null => (value ? new Date(value).toISOString() : null)

export const toImport = (row: ImportRow): Import => ({
  id: row.id,
  platform: row.platform,
  filename: row.filename,
  status: row.status,
  columns: row.columns,
  mapping: row.mapping,
  missing_fields: row.missing_fields,
  currency_code: row.currency_code,
  stock_location_id: row.stock_location_id,
  sales_channel_id: row.sales_channel_id,
  image_base_url: row.image_base_url,
  counts: row.counts,
  created_at: new Date(row.created_at).toISOString(),
  confirmed_at: iso(row.confirmed_at),
  finished_at: iso(row.finished_at),
  last_error: row.last_error,
})

const toProduct = (row: ProductRow): ImportProduct => ({
  id: row.id,
  rows: row.rows,
  handle: row.handle,
  title: row.title,
  skus: row.skus,
  variant_count: row.variant_count,
  min_price: row.price_range?.min ?? null,
  max_price: row.price_range?.max ?? null,
  image_count: row.image_count,
  categories: row.categories,
  action: row.action,
  outcome: row.outcome,
  reason: row.reason,
  product_id: row.product_id,
  warnings: row.warnings,
})

const service = (container: MedusaContainer) => container.resolve<ImportModuleService>(IMPORT_MODULE)

export async function retrieveImport(container: MedusaContainer, id: string): Promise<Import> {
  const [row] = await service(container).listImports({ id }, { select: IMPORT_FIELDS })
  if (!row) {
    throw new MedusaError(MedusaError.Types.NOT_FOUND, `Import with id ${id} was not found`)
  }
  return toImport(row)
}

export async function listImports(
  container: MedusaContainer,
  filters: { platform?: ImportPlatform[] },
  pagination: { skip: number; take?: number },
): Promise<{ imports: Import[]; count: number }> {
  const [rows, count] = await service(container).listAndCountImports(
    filters.platform ? { platform: filters.platform } : {},
    { select: IMPORT_FIELDS, order: { created_at: "DESC" }, ...pagination },
  )
  return { imports: rows.map(toImport), count }
}

export async function listImportProducts(
  container: MedusaContainer,
  id: string,
  filters: { action?: ImportProductAction[]; outcome?: ImportProductOutcome[] },
  pagination: { skip: number; take?: number },
): Promise<{ import_products: ImportProduct[]; count: number }> {
  await retrieveImport(container, id)
  const [rows, count] = await service(container).listAndCountImportProducts(
    {
      import_id: id,
      ...(filters.action ? { action: filters.action } : {}),
      ...(filters.outcome ? { outcome: filters.outcome } : {}),
    },
    { select: PRODUCT_FIELDS, order: { position: "ASC" }, ...pagination },
  )
  return { import_products: rows.map(toProduct), count }
}

export async function retrieveImportProduct(
  container: MedusaContainer,
  id: string,
  productId: string,
): Promise<ImportProductDetail> {
  const [row] = await service(container).listImportProducts(
    { id: productId, import_id: id },
    { select: [...PRODUCT_FIELDS, "data"] },
  )
  if (!row) {
    throw new MedusaError(
      MedusaError.Types.NOT_FOUND,
      `Product ${productId} was not found in import ${id}`,
    )
  }
  return { ...toProduct(row), data: row.data ?? null }
}
