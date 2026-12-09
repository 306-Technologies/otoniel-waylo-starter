import type { ImportCounts, ImportPlatform, ImportProductAction } from "@waylo-commerce/types"
import type { SourceProduct, Mapping } from "../../import/types"

export type PreviewRow = {
  position: number
  rows: number[]
  handle: string | null
  title: string | null
  skus: string[]
  variant_count: number
  price_range: { min: number; max: number } | null
  image_count: number
  categories: string[][]
  action: ImportProductAction
  reason: string | null
  product_id: string | null
  warnings: string[]
  data: SourceProduct | null
}

export type Preview = {
  status: "mapping" | "previewed"
  columns: string[]
  mapping: Mapping
  missing_fields: string[]
  counts: ImportCounts
  rows: PreviewRow[]
}

export type NewImport = {
  platform: ImportPlatform
  filename: string
  currency_code: string
  sales_channel_id: string
  stock_location_id: string | null
  image_base_url: string | null
}
